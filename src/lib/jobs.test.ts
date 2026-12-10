import { describe, it, expect } from 'vitest';
import {
    filterJobs,
    formatPostedDate,
    getCareersSummary,
    getDepartments,
    getLocations,
    resetJobFilters,
    sortByNewest,
} from './jobs';
import type { Job } from '../types/job';

function makeJob(slug: string, postedDate: string): Job {
    return {
        slug,
        title: `Role ${slug}`,
        department: 'Technology',
        location: 'Remote',
        type: 'Full-time',
        remote: true,
        postedDate,
        summary: 'A role.',
    };
}

describe('sortByNewest', () => {
    it('orders jobs by posted date, newest first', () => {
        const jobs = [
            makeJob('a', '2027-01-01'),
            makeJob('b', '2027-03-15'),
            makeJob('c', '2027-02-10'),
        ];
        expect(sortByNewest(jobs).map((j) => j.slug)).toEqual(['b', 'c', 'a']);
    });

    it('does not mutate the input array', () => {
        const jobs = [makeJob('a', '2027-01-01'), makeJob('b', '2027-03-15')];
        const original = jobs.map((j) => j.slug);
        sortByNewest(jobs);
        expect(jobs.map((j) => j.slug)).toEqual(original);
    });
});

describe('formatPostedDate', () => {
    it('formats an ISO date as a readable string', () => {
        expect(formatPostedDate('2027-01-05')).toBe('January 5, 2027');
    });

    it('returns the raw value when the date is unparseable', () => {
        expect(formatPostedDate('not-a-date')).toBe('not-a-date');
    });
});

describe('filterJobs', () => {
    const technologyRemote = {
        ...makeJob('frontend', '2027-01-06'),
        title: 'Senior Frontend Engineer',
        department: 'Technology',
        location: 'Remote (US & Canada)',
    };
    const technologyOffice = {
        ...makeJob('data', '2027-01-20'),
        title: 'Data Platform Engineer',
        department: 'Technology',
        location: 'Woodinville, WA, USA',
    };
    const financeOffice = {
        ...makeJob('finance', '2027-04-05'),
        title: 'Financial Analyst',
        department: 'Finance',
        location: 'Woodinville, WA, USA',
    };
    const jobs = [technologyRemote, technologyOffice, financeOffice];

    it('filters by department', () => {
        expect(filterJobs(jobs, { department: 'Technology', location: '' }).map((job) => job.slug))
            .toEqual(['frontend', 'data']);
    });

    it('filters by location', () => {
        expect(filterJobs(jobs, { department: '', location: 'Woodinville, WA, USA' }).map((job) => job.slug))
            .toEqual(['data', 'finance']);
    });

    it('combines department and location with AND semantics', () => {
        expect(filterJobs(jobs, {
            department: 'Technology',
            location: 'Woodinville, WA, USA',
        }).map((job) => job.slug)).toEqual(['data']);
    });

    it('returns no jobs for unknown or unmatched filters', () => {
        expect(filterJobs(jobs, { department: 'Unknown', location: '' })).toEqual([]);
        expect(filterJobs(jobs, {
            department: 'Technology',
            location: 'Vancouver, Canada',
        })).toEqual([]);
    });

    it('returns all jobs when neither filter is selected', () => {
        expect(filterJobs(jobs, resetJobFilters())).toEqual(jobs);
    });

    it('returns no jobs for an empty input', () => {
        expect(filterJobs([], { department: 'Technology', location: '' })).toEqual([]);
    });

    it('does not mutate the input array', () => {
        const original = jobs.map((job) => job.slug);
        filterJobs(jobs, { department: 'Technology', location: '' });
        expect(jobs.map((job) => job.slug)).toEqual(original);
    });
});

describe('filter options', () => {
    const jobs = [
        makeJob('a', '2027-01-01'),
        { ...makeJob('b', '2027-01-02'), department: 'Finance', location: 'London' },
        { ...makeJob('c', '2027-01-03'), department: 'Technology', location: 'London' },
    ];

    it('returns sorted, unique departments', () => {
        expect(getDepartments(jobs)).toEqual(['Finance', 'Technology']);
    });

    it('returns sorted, unique locations', () => {
        expect(getLocations(jobs)).toEqual(['London', 'Remote']);
    });
});

describe('resetJobFilters', () => {
    it('clears department and location selections', () => {
        expect(resetJobFilters()).toEqual({ department: '', location: '' });
    });
});

describe('getCareersSummary', () => {
    it('counts roles and distinct departments, ignoring duplicates', () => {
        const jobs = [
            makeJob('a', '2027-01-01'),
            makeJob('b', '2027-01-02'),
            { ...makeJob('c', '2027-01-03'), department: 'Finance' },
        ];
        expect(getCareersSummary(jobs)).toEqual({ openRoleCount: 3, departmentCount: 2 });
    });

    it('treats department values as exact matches', () => {
        const jobs = [
            makeJob('a', '2027-01-01'),
            { ...makeJob('b', '2027-01-02'), department: 'technology' },
        ];
        expect(getCareersSummary(jobs).departmentCount).toBe(2);
    });

    it('returns zero counts for empty input', () => {
        expect(getCareersSummary([])).toEqual({ openRoleCount: 0, departmentCount: 0 });
    });
});
