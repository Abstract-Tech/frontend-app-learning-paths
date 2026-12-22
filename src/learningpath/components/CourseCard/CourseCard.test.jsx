import React from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { CourseCard } from './CourseCard';

jest.mock('@edx/frontend-platform/auth', () => ({ getAuthenticatedUser: () => ({ administrator: false }) }));
jest.mock('../../data/queries', () => ({
  usePrefetchCourseDetail: () => () => {},
  useCourseEnrollmentStatus: jest.fn(),
  useEnrollCourse: jest.fn(),
  useOrganizations: () => ({ data: {} }),
}));
jest.mock('../../utils', () => ({ buildCourseHomeUrl: () => '/home' }));
jest.mock('../../../hooks/useScreenSize', () => ({ useScreenSize: () => ({ isSmall: false, isMedium: false }) }));

const future = '2040-01-01T00:00:00Z';
const base = {
  id: 'course-v1:a+b+c', name: 'Course', org: 'a', startDate: future, percent: 1, courseImageAssetPath: '/img.png',
};
const renderCard = (status) => render(
  <MemoryRouter>
    <CourseCard course={{ ...base, status, access: { isStaff: false, isTooEarly: true } }} onClick={() => {}} />
  </MemoryRouter>,
);

describe('CourseCard with a future start date', () => {
  it('keeps "Start" and the access notice for a course that is not completed', () => {
    renderCard('Not started');
    expect(screen.getByText(/Access starts on/)).toBeTruthy();
  });

  it('does not show "Start" or the access notice for a completed course', () => {
    renderCard('Completed');
    expect(screen.queryByText(/Access starts on/)).toBeNull();
    expect(screen.queryByText('Start')).toBeNull();
  });
});
