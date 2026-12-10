/**
 * Pure, side-effect-free helpers for working with job postings.
 *
 * These operate on plain `Job[]` arrays (already loaded from the content
 * collection by the calling page) so they can be unit tested without the Astro
 * content runtime or a database.
 */
import type { Job } from '../types/job';

export interface JobFilters {
    department: string;
    location: string;
}

/** Return jobs sorted by posted date, newest first (does not mutate input). */
export function sortByNewest(jobs: Job[]): Job[] {
    return [...jobs].sort(
        (a, b) => new Date(b.postedDate).getTime() - new Date(a.postedDate).getTime(),
    );
}

/** Filter jobs by department and location using AND semantics. */
export function filterJobs(jobs: Job[], filters: JobFilters): Job[] {
    return jobs.filter((job) =>
        (!filters.department || job.department === filters.department)
        && (!filters.location || job.location === filters.location),
    );
}

/** Return sorted, unique department values for filter options. */
export function getDepartments(jobs: Job[]): string[] {
    return [...new Set(jobs.map((job) => job.department))]
        .sort((a, b) => a.localeCompare(b));
}

/** Return sorted, unique location values for filter options. */
export function getLocations(jobs: Job[]): string[] {
    return [...new Set(jobs.map((job) => job.location))]
        .sort((a, b) => a.localeCompare(b));
}

export interface CareersSummary {
    openRoleCount: number;
    departmentCount: number;
}

/** Count open roles and distinct (exact-match) departments across all jobs. */
export function getCareersSummary(jobs: Job[]): CareersSummary {
    return {
        openRoleCount: jobs.length,
        departmentCount: getDepartments(jobs).length,
    };
}

/** Return the filter values for the unfiltered state. */
export function resetJobFilters(): JobFilters {
    return { department: '', location: '' };
}

/**
 * Format an ISO-8601 date as a human-readable posted date,
 * e.g. "January 5, 2027". Falls back to the raw value if unparseable.
 */
export function formatPostedDate(iso: string): string {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) {
        return iso;
    }
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        timeZone: 'UTC',
    });
}
