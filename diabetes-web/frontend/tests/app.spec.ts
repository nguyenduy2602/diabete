import { test, expect } from "@playwright/test";
test("dashboard reads actual metadata, switches language and dark mode", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await expect(page.getByText("100,000", { exact: true })).toBeVisible();
  await expect(page.getByText("80.38%", { exact: true })).toBeVisible();
  await page.screenshot({
    path: "../docs/dashboard-desktop.png",
    fullPage: true,
  });
  await page.getByRole("button", { name: "Switch language" }).click();
  await expect(
    page.getByRole("heading", { name: "Understand data. Explore models." }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Dark mode", exact: true }).click();
  await expect(page.locator("html")).toHaveClass("dark");
  expect(errors).toEqual([]);
});
test("real prediction, trace, JSON export and input invalidation", async ({
  page,
}) => {
  await page.goto("/prediction");
  await page.locator("select[name=gender]").selectOption("Female");
  await page.locator("input[name=age]").fill("50");
  await page.locator("select[name=hypertension]").selectOption("0");
  await page.locator("select[name=heart_disease]").selectOption("0");
  await page.locator("select[name=smoking_history]").selectOption("never");
  await page.locator("input[name=bmi]").fill("27.32");
  // Laboratory fields begin empty and must be supplied explicitly.
  await expect(page.locator("input[name=HbA1c_level]")).toHaveValue("");
  await page.locator("input[name=HbA1c_level]").fill("6");
  await page.locator("input[name=blood_glucose_level]").fill("140");
  await page.getByRole("button", { name: "Chạy phân tích" }).click();
  await expect(page.getByText("0.0470", { exact: true })).toBeVisible();
  await expect(
    page.getByText("PredictionAgent", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("ReinforcementLearningAgent", { exact: true }),
  ).toBeVisible();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Tải báo cáo JSON" }).click();
  expect((await download).suggestedFilename()).toBe("glucoscope-report.json");
  await page.locator("input[name=age]").fill("51");
  await expect(page.getByText("0.0470", { exact: true })).not.toBeVisible();
});
test("chat retrieves sources, and unmatched question has no invented references", async ({
  page,
}) => {
  await page.goto("/chat");
  await page.locator("#question").fill("HbA1c A1C");
  await page.getByRole("button", { name: "Gửi câu hỏi" }).click();
  await expect(page.locator(".assistant-message")).toContainText("ba tháng");
  await expect(page.locator(".assistant-message a").first()).toHaveAttribute(
    "href",
    /niddk.nih.gov/,
  );
  await page.locator("#question").fill("xyzzy987654321");
  await page.getByRole("button", { name: "Gửi câu hỏi" }).click();
  await expect(page.locator(".assistant-message").last()).toContainText(
    "Không tìm thấy",
  );
  await expect(
    page.locator(".assistant-message").last().locator("a"),
  ).toHaveCount(0);
});
test("graph selection, benchmark filtering, simulation and deep links work", async ({
  page,
}) => {
  await page.goto("/knowledge");
  await page
    .locator(".react-flow__node")
    .filter({ hasText: "HbA1c / A1C" })
    .click();
  await expect(
    page.getByRole("heading", { name: "HbA1c / A1C" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Duyệt từ nút này" }).click();
  await expect(page.locator(".react-flow__node")).toHaveCount(3);
  await page.goto("/models");
  await page.getByLabel("Split", { exact: true }).selectOption("validation");
  await expect(page.getByText("79.37%", { exact: true })).toBeVisible();
  await page.goto("/lab");
  await expect(page.getByText("99.9%", { exact: true })).toBeVisible();
  await page.getByLabel("Episodes (10–3000)").fill("100");
  await page.getByRole("button", { name: "Chạy mô phỏng" }).click();
  await expect(
    page.getByText("Kết quả vừa chạy", { exact: true }),
  ).toBeVisible();
  await page.goto("/architecture");
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Rõ từng vai trò. Rõ từng bước." }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "CoordinatorAgent", exact: true }),
  ).toBeVisible();
});
test("mobile navigation and responsive pages avoid horizontal overflow", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const route of [
    "/",
    "/prediction",
    "/chat",
    "/knowledge",
    "/models",
    "/lab",
    "/architecture",
  ]) {
    await page.goto(route);
    await expect(page.locator("h1")).toBeVisible();
    await page.waitForTimeout(350);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
  }
  await page.goto("/");
  await expect(page.getByText("100,000", { exact: true })).toBeVisible();
  await page.screenshot({
    path: "../docs/dashboard-mobile.png",
    fullPage: true,
  });
  await page.getByRole("button", { name: "Menu", exact: true }).click();
  await page
    .getByRole("link", { name: "Phân tích mô hình", exact: true })
    .click();
  await expect(page.locator("h1")).toHaveText("Phân tích mô hình");
});
