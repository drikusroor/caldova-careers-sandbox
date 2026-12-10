import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// Derive the expected posting count from the job content collection so this
// assertion stays correct as roles are added or removed.
const jobsDir = fileURLToPath(new URL('../src/content/jobs', import.meta.url));
const expectedRoleCount = readdirSync(jobsDir).filter((f) => f.endsWith('.md')).length;

test.describe('Open roles listing', () => {
    test('shows the roles grid with all postings', async ({ page }) => {
        await page.goto('/');
        await expect(page.getByRole('heading', { name: 'Open roles' })).toBeVisible();

        const grid = page.getByTestId('roles-grid');
        await expect(grid).toBeVisible();
        await expect(page.getByTestId('role-card')).toHaveCount(expectedRoleCount);
    });

    test('links through to a role detail page', async ({ page }) => {
        await page.goto('/');
        const firstCard = page.getByTestId('role-card').first();
        const title = await firstCard.getByTestId('role-title').textContent();
        await firstCard.click();
        await expect(page.getByTestId('role-detail-title')).toHaveText(title!.trim());
        await expect(page.getByTestId('apply-form')).toBeVisible();
    });

    for (const { title, location } of [
        { title: 'Senior Frontend Engineer', location: 'Remote (US & Canada)' },
        { title: 'Financial Analyst', location: 'Woodinville, WA, USA' },
    ]) {
        test(`shows ${title} location on cards and details`, async ({ page }) => {
            await page.goto('/');
            const card = page.getByTestId('role-card').filter({
                has: page.getByRole('heading', { name: title, exact: true }),
            });

            await expect(card).toBeVisible();
            await expect(card.getByTestId('role-location')).toHaveText(location);
            await card.click();
            await expect(page.getByText(location, { exact: true })).toBeVisible();
        });
    }

    test('filters roles by department and location and resets the list', async ({ page }) => {
        await page.goto('/');

        await page.getByTestId('department-filter').selectOption({ label: 'Technology' });
        await expect(page.locator('[data-testid="role-card"]:visible')).toHaveCount(2);

        await page.getByTestId('department-filter').selectOption({ label: 'Finance' });
        await expect(page.locator('[data-testid="role-card"]:visible')).toHaveCount(2);

        await page.getByTestId('location-filter').selectOption({ label: 'Woodinville, WA, USA' });
        await expect(page.locator('[data-testid="role-card"]:visible')).toHaveCount(1);

        await page.getByTestId('role-filter-reset').click();
        await expect(page.getByTestId('department-filter')).toHaveValue('');
        await expect(page.getByTestId('location-filter')).toHaveValue('');
        await expect(page.getByTestId('role-card')).toHaveCount(expectedRoleCount);
    });

    test('shows stable careers summary counts while filtering and resetting', async ({ page }) => {
        await page.goto('/');
        const roleCount = page.getByTestId('open-roles-count');
        const departmentCount = page.getByTestId('departments-count');
        const departments = await page.getByTestId('role-card').evaluateAll((cards) =>
            cards.map((card) => card.getAttribute('data-department')),
        );
        expect(departments).not.toContain(null);
        const expectedDepartmentCount = new Set(departments).size;

        await expect(roleCount).toBeVisible();
        await expect(departmentCount).toBeVisible();
        await expect(roleCount).toHaveText(String(expectedRoleCount));
        await expect(departmentCount).toHaveText(String(expectedDepartmentCount));
        await expect(page.getByTestId('open-roles-label')).toHaveText('open roles');
        await expect(page.getByTestId('departments-label')).toHaveText('departments hiring');

        await page.getByTestId('department-filter').selectOption({ label: 'Technology' });
        await expect(page.locator('[data-testid="role-card"]:visible')).toHaveCount(2);
        await expect(roleCount).toHaveText(String(expectedRoleCount));
        await expect(departmentCount).toHaveText(String(expectedDepartmentCount));

        await page.getByTestId('location-filter').selectOption({ label: 'Woodinville, WA, USA' });
        await expect(page.locator('[data-testid="role-card"]:visible')).toHaveCount(0);
        await expect(page.getByTestId('filtered-empty-state')).toBeVisible();
        await expect(roleCount).toHaveText(String(expectedRoleCount));
        await expect(departmentCount).toHaveText(String(expectedDepartmentCount));

        await page.getByTestId('role-filter-reset').click();
        await expect(page.getByTestId('role-card')).toHaveCount(expectedRoleCount);
        await expect(roleCount).toHaveText(String(expectedRoleCount));
        await expect(departmentCount).toHaveText(String(expectedDepartmentCount));
    });

    test('shows a clear empty state for combined filters with no matches', async ({ page }) => {
        await page.goto('/');

        await page.getByTestId('department-filter').selectOption({ label: 'Technology' });
        await page.getByTestId('location-filter').selectOption({ label: 'Vancouver, Canada' });

        await expect(page.locator('[data-testid="role-card"]:visible')).toHaveCount(0);
        await expect(page.getByTestId('filtered-empty-state')).toBeVisible();
        await expect(page.getByText('No roles match the selected department and location.', { exact: true }))
            .toBeVisible();
    });

    test('has no automatically detectable accessibility violations', async ({ page }) => {
        await page.goto('/');
        const results = await new AxeBuilder({ page })
            .withTags(['wcag2a', 'wcag2aa'])
            .analyze();
        expect(results.violations).toEqual([]);
    });
});
