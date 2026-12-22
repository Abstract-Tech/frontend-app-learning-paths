import React from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { getConfig } from '@edx/frontend-platform';
import LearningPathDetailPage from './LearningPathDetails';
import { useLearningPathDetail } from '../../data/queries';

jest.mock('@edx/frontend-platform', () => ({ getConfig: jest.fn() }));
jest.mock('@edx/frontend-platform/auth', () => ({ getAuthenticatedUser: () => ({ administrator: false }) }));
jest.mock('../../data/queries', () => ({
  useLearningPathDetail: jest.fn(),
  useCoursesByIds: () => ({ data: [], isLoading: false, error: null }),
  useEnrollLearningPath: () => ({ mutateAsync: jest.fn() }),
  useOrganizations: () => ({ data: {} }),
}));
jest.mock('../CourseDetails/CourseDetails', () => ({ __esModule: true, default: () => null }));
jest.mock('../../progress', () => ({ CoursesWithProgressList: () => null }));
jest.mock('../../../hooks/useScreenSize', () => ({ useScreenSize: () => ({ isSmall: false }) }));
jest.mock('../../components/RecommendedCourses', () => ({ __esModule: true, default: () => null }));

const renderPage = (detail, config = {}) => {
  getConfig.mockReturnValue(config);
  useLearningPathDetail.mockReturnValue({ data: { displayName: 'LP', steps: [], ...detail }, isLoading: false });
  return render(
    <MemoryRouter initialEntries={['/learningpath/path-v1:a+b+c+d']}>
      <Routes><Route path="/learningpath/:key" element={<LearningPathDetailPage />} /></Routes>
    </MemoryRouter>,
  );
};

describe('LearningPathDetailPage hero info', () => {
  it('shows "Sequential" for a sequential path and "Self-paced" otherwise', () => {
    const { unmount } = renderPage({ sequential: true });
    expect(screen.getByText('Sequential')).toBeTruthy();
    expect(screen.queryByText('Self-paced')).toBeNull();
    unmount();
    renderPage({ sequential: false });
    expect(screen.getByText('Self-paced')).toBeTruthy();
  });

  it('hides the certificate info unless certificates are enabled', () => {
    const { unmount } = renderPage({});
    expect(screen.queryByText('Certificate')).toBeNull();
    unmount();
    renderPage({}, { LEARNING_PATH_CERTIFICATES_ENABLED: 'true' });
    expect(screen.getByText('Certificate')).toBeTruthy();
  });
});
