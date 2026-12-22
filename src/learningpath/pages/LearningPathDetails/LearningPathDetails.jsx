import React, { useMemo, useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Row, Spinner, Nav, Icon, ModalLayer, Button, Chip, Image, Collapsible, Alert,
} from '@openedx/paragon';
import {
  Person,
  Award,
  Calendar,
  FormatListBulleted,
  AccessTimeFilled,
  ChevronLeft,
} from '@openedx/paragon/icons';
import { getConfig } from '@edx/frontend-platform';
import { getAuthenticatedUser } from '@edx/frontend-platform/auth';
import {
  useLearningPathDetail, useCoursesByIds, useEnrollLearningPath, useOrganizations,
} from '../../data/queries';
import CourseDetailPage from '../CourseDetails/CourseDetails';
import { CoursesWithProgressList } from '../../progress';
import RecommendedCourses from '../../components/RecommendedCourses';
import { useScreenSize } from '../../../hooks/useScreenSize';
import { sanitizeHtml } from '../../../util/sanitizeHtml';
import { buildAssetUrl } from '../../../util/assetUrl';
import './LearningPathDetails.scss';

/* Rich text is sanitized by sanitizeHtml before rendering. */
/* eslint-disable react/no-danger */

const LearningPathDetailPage = () => {
  const { isSmall } = useScreenSize();
  const { key } = useParams();
  const { administrator } = getAuthenticatedUser() || {};
  const [selectedCourseKey, setSelectedCourseKey] = useState(null);
  const [enrolling, setEnrolling] = useState(false);
  const [enrollmentError, setEnrollmentError] = useState(null);
  const [openCollapsible, setOpenCollapsible] = useState(null);

  const [activeTab, setActiveTab] = useState(null);
  const handleTabSelect = (selectedKey) => {
    setActiveTab(selectedKey);
  };

  const handleCollapsibleToggle = (collapsibleId) => {
    setOpenCollapsible(openCollapsible === collapsibleId ? null : collapsibleId);
  };

  // Scroll to the top when the component mounts.
  useEffect(() => {
    // Add a timeout to ensure DOM updates are complete.
    const id = setTimeout(() => window.scrollTo({ top: 0, behavior: 'auto' }), 10);
    return () => clearTimeout(id);
  }, []);

  const {
    data: detail,
    isLoading: loadingDetail,
    error: detailError,
  } = useLearningPathDetail(key);

  useEffect(() => {
    if (detail && activeTab === null) {
      setActiveTab(detail.enrollmentDate ? 'courses' : 'about');
    }
  }, [detail, activeTab]);

  const courseIds = useMemo(() => (detail && detail.steps ? detail.steps.map(step => step.courseKey) : []), [detail]);

  const {
    data: coursesForPath,
    isLoading: loadingCourses,
    error: coursesError,
  } = useCoursesByIds(courseIds);

  const enrollMutation = useEnrollLearningPath();

  const accessUntilDate = useMemo(() => {
    if (!coursesForPath) {
      return null;
    }

    let maxDate = null;
    for (const c of coursesForPath) {
      if (c.endDate) {
        const endDateObj = new Date(c.endDate);
        if (!maxDate || endDateObj > maxDate) {
          maxDate = endDateObj;
        }
      }
    }
    return maxDate;
  }, [coursesForPath]);

  // In the details view, open the course details modal.
  const handleCourseViewButton = (courseId) => {
    setTimeout(() => window.scrollTo({ top: 0, behavior: 'smooth' }), 10);
    setSelectedCourseKey(courseId);
  };

  const handleCloseCourseModal = () => {
    setSelectedCourseKey(null);
  };

  const handleEnrollClick = async () => {
    if (detail && !detail.enrollmentDate) {
      setEnrollmentError(null);
      setEnrolling(true);
      let enrolled = false;
      try {
        await enrollMutation.mutateAsync(key);
        enrolled = true;
      } catch (error) {
        setEnrollmentError('We couldn\'t enroll you in this learning path. Please try again.');
        // eslint-disable-next-line no-console
        console.error('Enrollment failed:', error);
      } finally {
        if (enrolled) {
          setActiveTab('courses');
        }
        setEnrolling(false);
      }
    }
  };

  // TODO: Retrieve this from the backend.
  const org = key?.match(/path-v1:([^+]+)/)?.[1] || null;
  const { data: organizations = {} } = useOrganizations();
  const orgData = useMemo(() => ({
    name: organizations[org]?.name || org,
    logo: organizations[org]?.logo,
  }), [organizations, org]);

  let content;
  if (loadingDetail || loadingCourses) {
    content = (
      <div className="d-flex justify-content-center align-items-center vh-100">
        <Spinner animation="border" variant="primary" />
      </div>
    );
  } else if (detailError || !detail) {
    content = (
      <div className="p-4">
        <p>Failed to load detail</p>
        <Link to="/">
          <Icon src={ChevronLeft} />
          <span>Go Back</span>
        </Link>
      </div>
    );
  } else {
    const {
      displayName,
      image,
      subtitle,
      duration,
      timeCommitment,
      requiredSkills,
      description,
      enrollmentDate,
      sequential,
    } = detail;

    // Only advertise a certificate when the deployment has the certificate plugin configured.
    const certificatesEnabled = [true, 'true'].includes(getConfig().LEARNING_PATH_CERTIFICATES_ENABLED);

    // Hero section - same for both full view and enrolled view.
    const heroSection = (
      <div className="hero">
        <header className="learning-path-hero">
          <div className="learning-path-hero__content">
            <Link to="/" className="learning-path-hero__back-link d-inline-flex align-items-center">
              <Icon src={ChevronLeft} />
              <span>Go Back</span>
            </Link>
            <div className="learning-path-hero__summary">
              <Chip iconBefore={FormatListBulleted} className="lp-chip">LEARNING PATH</Chip>
              <h1 className="learning-path-hero__title">{displayName}</h1>
              <div
                className="learning-path-hero__subtitle text-muted"
                dangerouslySetInnerHTML={{ __html: sanitizeHtml(subtitle || 'No subtitle available.') }}
              />
            </div>
          </div>
          <div className="learning-path-hero__media">
            {image ? (
              <Image
                src={buildAssetUrl(image)}
                alt={`${displayName} learning path image`}
                className="learning-path-hero__image"
              />
            ) : (
              <div className="learning-path-hero__image-fallback" aria-hidden="true" />
            )}
            {orgData.logo && (
              <Image
                src={buildAssetUrl(orgData.logo)}
                alt={`${orgData.name} logo`}
                className="learning-path-hero__logo"
              />
            )}
          </div>
        </header>
        {enrollmentError && (
          <div className="px-3 px-md-4" role="alert">
            <Alert variant="danger" className="mb-3">{enrollmentError}</Alert>
          </div>
        )}
        {isSmall && (
          <div className="learning-path-actions-mobile">
            {administrator && (
              <Button as={Link} to={`/edit/${encodeURIComponent(key)}`} variant="outline-primary">
                Edit
              </Button>
            )}
            <Button
              variant={enrollmentDate ? 'secondary' : 'primary'}
              onClick={handleEnrollClick}
              disabled={enrolling || !!enrollmentDate}
            >
              {(() => {
                if (enrolling) { return 'Enrolling...'; }
                if (enrollmentDate) { return 'Enrolled'; }
                return 'Enroll';
              })()}
            </Button>
          </div>
        )}
        <div className="lp-hero-info-surface">
          <Row className="m-0 px-3 px-md-4 py-3 flex-column flex-md-row align-items-start hero-info lp-hero-info">
            {accessUntilDate && (
              <div className="d-flex">
                <Icon src={AccessTimeFilled} className="mr-4 mb-3.5" />
                <div>
                  <p className="mb-0 font-weight-bold">
                    {accessUntilDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                  </p>
                  <p className="mb-0 text-muted">Access ends</p>
                </div>
              </div>
            )}
            {certificatesEnabled && (
              <div className="d-flex">
                <Icon src={Award} className="mr-4 mb-3.5" />
                <div>
                  <p className="mb-0 font-weight-bold">Certificate</p>
                  <p className="mb-0 text-muted">Awarded upon completing the learning path</p>
                </div>
              </div>
            )}
            <div className="d-flex">
              <Icon src={Calendar} className="mr-4 mb-3.5" />
              <div>
                <p className="mb-0 font-weight-bold">
                  {duration || 'Duration not available'}
                </p>
                <p className="mb-0 text-muted">{timeCommitment || 'Duration'}</p>
              </div>
            </div>
            <div className="d-flex">
              <Icon src={Person} className="mr-4 mb-3.5" />
              <div>
                <p className="mb-0 font-weight-bold">{sequential ? 'Sequential' : 'Self-paced'}</p>
                <p className="mb-0 text-muted">
                  {sequential ? 'Complete the courses in order' : 'Progress at your own speed'}
                </p>
              </div>
            </div>
          </Row>
        </div>
      </div>
    );

    content = (
      <div className="detail-page learning-path-detail-page">
        {heroSection}
        {!isSmall && (
          <div className="tabs">
            <Nav
              variant="tabs"
              onSelect={handleTabSelect}
              className="border-bottom-0"
              activeKey={activeTab}
            >
              <Nav.Item>
                <Nav.Link eventKey="about" className="font-weight-normal">About</Nav.Link>
              </Nav.Item>
              <Nav.Item>
                <Nav.Link eventKey="courses" className="font-weight-normal">Courses</Nav.Link>
              </Nav.Item>
              {requiredSkills && requiredSkills.length > 0 && (
                <Nav.Item>
                  <Nav.Link eventKey="requirements" className="font-weight-normal">Requirements</Nav.Link>
                </Nav.Item>
              )}
            </Nav>
            <div className="tabs-actions">
              {administrator && (
                <Button as={Link} to={`/edit/${encodeURIComponent(key)}`} variant="outline-primary">
                  Edit
                </Button>
              )}
              <Button
                variant="primary"
                onClick={handleEnrollClick}
                disabled={enrolling || !!enrollmentDate}
              >
                {(() => {
                  if (enrolling) { return 'Enrolling...'; }
                  if (enrollmentDate) { return 'Enrolled'; }
                  return 'Enroll';
                })()}
              </Button>
            </div>
          </div>
        )}
        <div className="py-5 lp-info">
          {isSmall ? (
            <div className="mobile-content">
              <Collapsible
                title="About"
                open={openCollapsible === 'about'}
                onToggle={() => handleCollapsibleToggle('about')}
                className="mb-2"
              >
                <section id="about">
                  {/* eslint-disable-next-line react/no-danger */}
                  <div dangerouslySetInnerHTML={{ __html: sanitizeHtml(description || 'No description available.') }} />
                </section>
              </Collapsible>

              <Collapsible
                title="Courses"
                open={openCollapsible === 'courses'}
                onToggle={() => handleCollapsibleToggle('courses')}
                className="mb-2"
              >
                <section id="courses">
                  {coursesError && (
                    <Alert variant="danger">We couldn&apos;t load the courses for this learning path.</Alert>
                  )}
                  {!loadingCourses && !coursesError && (!coursesForPath || coursesForPath.length === 0) && (
                    <p>No sub-courses found in this learning path.</p>
                  )}
                  {!loadingCourses && !coursesError && coursesForPath && coursesForPath.length > 0 && (
                    <CoursesWithProgressList
                      courses={coursesForPath}
                      learningPathSteps={detail?.steps}
                      learningPathId={key}
                      enrollmentDateInLearningPath={enrollmentDate}
                      onCourseClick={handleCourseViewButton}
                    />
                  )}
                  <RecommendedCourses />
                </section>
              </Collapsible>

              {requiredSkills && requiredSkills.length > 0 && (
                <Collapsible
                  title="Requirements"
                  open={openCollapsible === 'requirements'}
                  onToggle={() => handleCollapsibleToggle('requirements')}
                  className="mb-2"
                >
                  <section id="requirements">
                    {requiredSkills.filter(skillObj => skillObj?.skill?.displayName).map((skillObj) => (
                      <p key={`requirement-${skillObj.skill.displayName.replace(/\s+/g, '-').substring(0, 40)}`}>
                        {skillObj.skill.displayName}
                      </p>
                    ))}
                  </section>
                </Collapsible>
              )}
            </div>
          ) : (
            <div className="desktop-content">
              {activeTab === 'about' && (
                <section id="about">
                  <h2>About</h2>
                  {/* eslint-disable-next-line react/no-danger */}
                  <div dangerouslySetInnerHTML={{ __html: sanitizeHtml(description || 'No description available.') }} />
                </section>
              )}
              {activeTab === 'courses' && (
                <div id="courses-section-wrapper">
                  <section id="courses" className="mx-auto">
                    <h2>Courses</h2>
                    {coursesError && (
                      <Alert variant="danger">We couldn&apos;t load the courses for this learning path.</Alert>
                    )}
                    {!loadingCourses && !coursesError && (!coursesForPath || coursesForPath.length === 0) && (
                      <p>No sub-courses found in this learning path.</p>
                    )}
                    {!loadingCourses && !coursesError && coursesForPath && coursesForPath.length > 0 && (
                      <CoursesWithProgressList
                        courses={coursesForPath}
                        learningPathSteps={detail?.steps}
                        learningPathId={key}
                        enrollmentDateInLearningPath={enrollmentDate}
                        onCourseClick={handleCourseViewButton}
                      />
                    )}
                    <RecommendedCourses />
                  </section>
                </div>
              )}
              {activeTab === 'requirements' && (
                <section id="requirements">
                  <h2>Requirements</h2>
                  {requiredSkills.filter(skillObj => skillObj?.skill?.displayName).map((skillObj) => (
                    <p key={`requirement-${skillObj.skill.displayName.replace(/\s+/g, '-').substring(0, 40)}`}>
                      {skillObj.skill.displayName}
                    </p>
                  ))}
                </section>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <>
      {content}

      {selectedCourseKey && (
        <ModalLayer
          isOpen
          onClose={handleCloseCourseModal}
          className="lp-course-modal-layer"
        >
          <CourseDetailPage
            isModalView
            courseKey={selectedCourseKey}
            onClose={handleCloseCourseModal}
            learningPathTitle={detail?.displayName}
          />
        </ModalLayer>
      )}
    </>
  );
};

export default LearningPathDetailPage;
