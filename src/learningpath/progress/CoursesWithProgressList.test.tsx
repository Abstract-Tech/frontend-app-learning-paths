import React from 'react';
import { render, screen } from '@testing-library/react';
import CoursesWithProgressList from './CoursesWithProgressList';

jest.mock('./CourseWithProgress', () => ({ __esModule: true, default: () => <div>course</div> }));
jest.mock('./ProgressIndicator', () => ({ __esModule: true, default: () => <div /> }));

const course = (status: any) => ({
  id: `c-${status}`, name: 'n', org: 'o', status, percent: 0,
});

describe('CoursesWithProgressList', () => {
  const props = { learningPathId: 'p', onCourseClick: jest.fn() };

  it('hides the completion message while courses are unfinished', () => {
    render(<CoursesWithProgressList {...props} courses={[course('Completed'), course('In progress')]} />);
    expect(screen.queryByText(/Congratulations/)).toBeNull();
  });

  it('shows the completion message when every course is completed', () => {
    render(<CoursesWithProgressList {...props} courses={[course('Completed'), course('Completed')]} />);
    expect(screen.getByText(/Congratulations/)).toBeTruthy();
  });
});
