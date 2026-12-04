import { test, expect, type Page, type APIRequestContext } from '@playwright/test';

// Regression guards for the Việc 1 audit: every create form below either (a) got a missing
// required-field asterisk, or (b) got its submit button newly blocked when a backend-required
// field was empty — mirroring the earlier "Tên kỳ thi"/"Validation failed" bug class. Each test
// asserts the submit button toggles disabled→enabled around that exact field, then (where cheap
// and safe) completes a real create + cleanup so positive-path also has coverage.
const ADMIN = { identifier: 'admin@navilearn.local', password: 'Admin@123' };
// Exists in the real seeded DB (confirmed via GET /knowledge-items) — unlike the "Vật chất" leaf
// admin-crud.spec.ts depends on, which is no longer present after a DB reset; this file avoids
// that stale dependency entirely by using a concept this script verified live.
const CONCEPT_NAME = 'Phép biện chứng duy vật';
const SUFFIX = `${Date.now().toString().slice(-6)}${Math.random().toString(36).slice(2, 6)}`;
const API = 'http://localhost:5000/api/v1';

async function login(page: Page, identifier: string, password: string) {
  await page.goto('/login');
  await page.locator('input[name="identifier"]:visible').fill(identifier);
  await page.locator('input[name="password"]:visible').fill(password);
  await page.getByRole('button', { name: 'Đăng nhập' }).locator('visible=true').first().click();
  await page.waitForURL(/\/admin/, { timeout: 15_000 });
}

async function apiLogin(request: APIRequestContext, identifier: string, password: string) {
  const res = await request.post(`${API}/auth/login`, { data: { email: identifier, password } });
  const body = await res.json();
  return body.data.accessToken as string;
}

async function findConceptByName(request: APIRequestContext, token: string, name: string) {
  const res = await request.get(`${API}/knowledge-items?q=${encodeURIComponent(name)}&limit=50`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const concepts = (await res.json()).data as Array<{ _id: string; name: string }>;
  return concepts.find((c) => c.name === name);
}

async function pickConcept(page: Page, name: string) {
  await page.getByRole('combobox').first().click();
  const panel = page.getByRole('listbox').locator('xpath=..');
  await panel.getByPlaceholder('Tìm theo tên kiến thức…').fill(name);
  await page.getByRole('option', { name, exact: true }).click();
}

test.describe.serial('Required-field audit: submit blocking + Vietnamese messages on Thêm mới forms', () => {
  let conceptId: string;

  test.beforeAll(async ({ request }) => {
    const token = await apiLogin(request, ADMIN.identifier, ADMIN.password);
    const concept = await findConceptByName(request, token, CONCEPT_NAME);
    expect(concept, `seeded concept "${CONCEPT_NAME}" must exist`).toBeTruthy();
    conceptId = concept!._id;
  });

  test('1. Question bank: submit blocked until nội dung câu hỏi is filled, then creates + cleans up', async ({
    page,
    request,
  }) => {
    await login(page, ADMIN.identifier, ADMIN.password);
    await page.goto('/admin/questions');
    await page.getByRole('button', { name: 'Thêm mới' }).first().click();
    await pickConcept(page, CONCEPT_NAME);

    const submit = page.getByRole('button', { name: 'Thêm mới' }).last();
    await expect(submit).toBeDisabled();

    const questionText = `Câu hỏi E2E ${SUFFIX}?`;
    await page.getByPlaceholder('Nhập nội dung câu hỏi').fill(questionText);
    await expect(submit).toBeEnabled();
    // Default MCQ option slots start empty — the cross-field "needs >=2 options, 1 correct" rule
    // isn't gated by the `disabled` prop (it's a .refine(), not a plain required field), so a real
    // create needs them filled or the backend rejects the submit.
    await page.getByPlaceholder('Nhập phương án 1').fill('Đáp án đúng');
    await page.getByPlaceholder('Nhập phương án 2').fill('Đáp án sai');
    await submit.click();
    await expect(page.getByText('Đã tạo câu hỏi')).toBeVisible({ timeout: 10_000 });

    const token = await apiLogin(request, ADMIN.identifier, ADMIN.password);
    const res = await request.get(`${API}/question-bank-items?concept=${conceptId}&limit=50`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const created = ((await res.json()).data as Array<{ _id: string; text: string }>).find(
      (q) => q.text === questionText,
    );
    expect(created, 'created question must be findable via the API').toBeTruthy();
    if (created) {
      await request.delete(`${API}/question-bank-items/${created._id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
    }
  });

  test('2. Assessment config: submit stays blocked while Câu hỏi is empty (regression guard)', async ({ page }) => {
    await login(page, ADMIN.identifier, ADMIN.password);
    await page.goto('/admin/exam-configs');
    await page.getByRole('button', { name: 'Thêm mới' }).first().click();
    await page.getByPlaceholder('Nhập tên đề bài').fill(`Đề E2E ${SUFFIX}`);
    await pickConcept(page, CONCEPT_NAME);

    const submit = page.getByRole('button', { name: 'Thêm mới' }).last();
    // Title + concept filled, Câu hỏi still empty — must stay blocked (this is exactly the gap
    // found in the audit: backend requires questions.min(1) but the UI didn't block on it before).
    await expect(submit).toBeDisabled();

    await page.getByPlaceholder('Nhập mã câu hỏi').fill(conceptId);
    await expect(submit).toBeEnabled();
  });

  test('3. Plan template: submit blocked until every step has a title (regression guard), then creates + cleans up', async ({
    page,
    request,
  }) => {
    await login(page, ADMIN.identifier, ADMIN.password);
    await page.goto('/admin/plan-template-items');
    await page.getByRole('button', { name: 'Thêm mới' }).first().click();

    const templateTitle = `Lộ trình E2E ${SUFFIX}`;
    await page.getByPlaceholder('Nhập tên lộ trình ôn tập').fill(templateTitle);

    const submit = page.getByRole('button', { name: 'Thêm mới' }).last();
    // Default template starts with one step whose title is empty — must stay blocked.
    await expect(submit).toBeDisabled();

    await page.getByPlaceholder('Nhập tên buổi học').fill(`Buổi E2E ${SUFFIX}`);
    await expect(submit).toBeEnabled();
    await submit.click();
    await expect(page.getByText('Đã lưu nháp lộ trình mẫu')).toBeVisible({ timeout: 10_000 });

    const token = await apiLogin(request, ADMIN.identifier, ADMIN.password);
    const res = await request.get(`${API}/plan-template-items?limit=200`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const created = ((await res.json()).data as Array<{ _id: string; title: string }>).find(
      (t) => t.title === templateTitle,
    );
    expect(created, 'created plan template must be findable via the API').toBeTruthy();
    if (created) {
      await request.delete(`${API}/plan-template-items/${created._id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
    }
  });

  test('4. Flashcard: deck + card submit blocked on empty required fields, then creates + cleans up', async ({
    page,
    request,
  }) => {
    await login(page, ADMIN.identifier, ADMIN.password);
    await page.goto('/admin/flashcard-items');
    await page.getByRole('button', { name: 'Thêm bộ thẻ' }).click();

    const deckSubmit = page.getByRole('button', { name: 'Thêm mới' }).last();
    await expect(deckSubmit).toBeDisabled();

    const deckTitle = `Bộ thẻ E2E ${SUFFIX}`;
    await page.getByPlaceholder('Nhập tên bộ thẻ').fill(deckTitle);
    await expect(deckSubmit).toBeDisabled(); // concept still unpicked
    await pickConcept(page, CONCEPT_NAME);
    await expect(deckSubmit).toBeEnabled();
    await deckSubmit.click();
    await expect(page.getByText(deckTitle)).toBeVisible({ timeout: 10_000 });

    const deckRow = page.getByRole('row', { name: new RegExp(deckTitle) });
    await deckRow.getByRole('button').last().click();
    await page.getByText('Xem chi tiết & thẻ').click();
    await page.getByRole('button', { name: 'Thêm thẻ' }).first().click();

    const cardSubmit = page.getByRole('button', { name: 'Thêm mới' }).last();
    await expect(cardSubmit).toBeDisabled();
    await page.getByRole('textbox', { name: 'Mặt trước (câu hỏi)' }).fill(`Câu hỏi ${SUFFIX}`);
    await expect(cardSubmit).toBeDisabled(); // back still empty
    await page.getByRole('textbox', { name: 'Mặt sau (đáp án)' }).fill(`Đáp án ${SUFFIX}`);
    await expect(cardSubmit).toBeEnabled();
    await cardSubmit.click();
    await expect(page.getByText(`Câu hỏi ${SUFFIX}`)).toBeVisible({ timeout: 10_000 });

    const token = await apiLogin(request, ADMIN.identifier, ADMIN.password);
    const res = await request.get(`${API}/flashcard-deck-items?limit=200`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const created = ((await res.json()).data as Array<{ _id: string; title: string }>).find(
      (d) => d.title === deckTitle,
    );
    expect(created, 'created deck must be findable via the API').toBeTruthy();
    if (created) {
      await request.delete(`${API}/flashcard-deck-items/${created._id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
    }
  });

  test('5. Rubric: submit blocked until title/concept/criteria are set, then creates + archives', async ({
    page,
    request,
  }) => {
    await login(page, ADMIN.identifier, ADMIN.password);
    await page.goto('/admin/exam-configs/rubrics');
    await page.getByRole('button', { name: 'Thêm mới' }).click();

    const submit = page.getByRole('button', { name: 'Thêm mới' }).last();
    // Default state: title/concept empty, one unnamed criterion row — must stay blocked.
    await expect(submit).toBeDisabled();

    const rubricTitle = `Rubric E2E ${SUFFIX}`;
    await page.getByPlaceholder('Nhập tên rubric').fill(rubricTitle);
    await page.getByPlaceholder('Nhập mã kiến thức').fill(conceptId);
    await expect(submit).toBeDisabled(); // criterion name still empty, weight sum 0%

    await page.getByPlaceholder('Nhập tên tiêu chí').fill('Tiêu chí E2E');
    await expect(submit).toBeEnabled(); // default weightPct is already 100
    await submit.click();
    await expect(page.getByText('Đã tạo rubric mới')).toBeVisible({ timeout: 10_000 });

    const token = await apiLogin(request, ADMIN.identifier, ADMIN.password);
    const res = await request.get(`${API}/assessment-config-items/rubrics?limit=200`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const created = ((await res.json()).data as Array<{ _id: string; title: string }>).find(
      (r) => r.title === rubricTitle,
    );
    expect(created, 'created rubric must be findable via the API').toBeTruthy();
    if (created) {
      // No hard-delete route for rubrics — archive it, same soft-delete convention used elsewhere.
      await request.patch(`${API}/assessment-config-items/rubrics/${created._id}/status`, {
        headers: { Authorization: `Bearer ${token}` },
        data: { status: 'archived' },
      });
    }
  });
});
