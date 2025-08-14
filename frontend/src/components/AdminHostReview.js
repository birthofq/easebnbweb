import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

const AdminHostReview = () => {
  const { user } = useAuth();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedApplication, setSelectedApplication] = useState(null);
  const [filter, setFilter] = useState('pending');
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    fetchApplications();
  }, [filter]);

  const fetchApplications = async () => {
    try {
      setLoading(true);
      const response = await fetch(
        `/api/admin/host-applications?status=${filter}`,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem('token')}`,
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        setApplications(data.applications || []);
      }
    } catch (error) {
      console.error('Error fetching applications:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleApplicationAction = async (
    applicationId,
    action,
    reason = ''
  ) => {
    try {
      setProcessing(true);
      const response = await fetch(
        `/api/admin/host-applications/${applicationId}/${action}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${localStorage.getItem('token')}`,
          },
          body: JSON.stringify({ reason }),
        }
      );

      if (response.ok) {
        // Refresh applications list
        await fetchApplications();
        setSelectedApplication(null);
        alert(`Application ${action}d successfully`);
      } else {
        const data = await response.json();
        alert(`Error: ${data.message}`);
      }
    } catch (error) {
      console.error(`Error ${action}ing application:`, error);
      alert(`Error ${action}ing application`);
    } finally {
      setProcessing(false);
    }
  };

  const handleDocumentAction = async (
    userId,
    documentId,
    action,
    reason = ''
  ) => {
    try {
      const response = await fetch(
        `/api/admin/documents/${userId}/${documentId}/${action}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${localStorage.getItem('token')}`,
          },
          body: JSON.stringify({ reason }),
        }
      );

      if (response.ok) {
        // Refresh selected application
        const updatedApp = applications.find(
          (app) => app._id === selectedApplication._id
        );
        if (updatedApp) {
          setSelectedApplication({ ...updatedApp });
        }
        alert(`Document ${action}d successfully`);
      }
    } catch (error) {
      console.error(`Error ${action}ing document:`, error);
    }
  };

  const ApplicationCard = ({ application }) => (
    <div
      className='application-card'
      onClick={() => setSelectedApplication(application)}
    >
      <div className='applicant-info'>
        <h3>
          {application.firstName} {application.lastName}
        </h3>
        <p>{application.email}</p>
        <p>{application.phoneNumber}</p>
      </div>
      <div className='application-meta'>
        <span className={`status-badge ${application.hostApplicationStatus}`}>
          {application.hostApplicationStatus}
        </span>
        <p className='application-date'>
          Applied:{' '}
          {new Date(application.hostApplicationDate).toLocaleDateString()}
        </p>
        <div className='progress-indicator'>
          Progress: {application.applicationProgress}%
        </div>
      </div>
      <div className='application-stats'>
        <span>Documents: {application.verificationDocuments?.length || 0}</span>
        <span>
          Location: {application.address?.city}, {application.address?.state}
        </span>
      </div>
    </div>
  );

  const ApplicationDetails = ({ application }) => (
    <div className='application-details'>
      <div className='details-header'>
        <h2>Host Application Review</h2>
        <button
          className='close-btn'
          onClick={() => setSelectedApplication(null)}
        >
          ×
        </button>
      </div>

      <div className='applicant-summary'>
        <div className='summary-section'>
          <h3>Applicant Information</h3>
          <div className='info-grid'>
            <div className='info-item'>
              <label>Name:</label>
              <span>
                {application.firstName} {application.lastName}
              </span>
            </div>
            <div className='info-item'>
              <label>Email:</label>
              <span>{application.email}</span>
            </div>
            <div className='info-item'>
              <label>Phone:</label>
              <span>{application.phoneNumber}</span>
            </div>
            <div className='info-item'>
              <label>Application Date:</label>
              <span>
                {new Date(application.hostApplicationDate).toLocaleDateString()}
              </span>
            </div>
          </div>
        </div>

        <div className='summary-section'>
          <h3>Address</h3>
          <div className='address-info'>
            <p>{application.address?.street}</p>
            <p>
              {application.address?.city}, {application.address?.state}{' '}
              {application.address?.zipCode}
            </p>
            <p>{application.address?.country}</p>
          </div>
        </div>

        <div className='summary-section'>
          <h3>About</h3>
          <p className='about-text'>{application.about}</p>
        </div>

        <div className='summary-section'>
          <h3>Emergency Contact</h3>
          <div className='info-grid'>
            <div className='info-item'>
              <label>Name:</label>
              <span>{application.emergencyContact?.name}</span>
            </div>
            <div className='info-item'>
              <label>Phone:</label>
              <span>{application.emergencyContact?.phone}</span>
            </div>
            <div className='info-item'>
              <label>Relationship:</label>
              <span>{application.emergencyContact?.relationship}</span>
            </div>
          </div>
        </div>

        <div className='summary-section'>
          <h3>Bank Details</h3>
          <div className='info-grid'>
            <div className='info-item'>
              <label>Account Holder:</label>
              <span>{application.bankDetails?.accountHolderName}</span>
            </div>
            <div className='info-item'>
              <label>Bank Name:</label>
              <span>{application.bankDetails?.bankName}</span>
            </div>
            <div className='info-item'>
              <label>Account Type:</label>
              <span>{application.bankDetails?.accountType}</span>
            </div>
            <div className='info-item'>
              <label>Verified:</label>
              <span
                className={
                  application.bankDetails?.isVerified
                    ? 'verified'
                    : 'unverified'
                }
              >
                {application.bankDetails?.isVerified ? 'Yes' : 'No'}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className='documents-section'>
        <h3>Verification Documents</h3>
        {application.verificationDocuments &&
        application.verificationDocuments.length > 0 ? (
          <div className='documents-grid'>
            {application.verificationDocuments.map((doc, index) => (
              <div key={index} className='document-review-card'>
                <div className='document-header'>
                  <h4>{doc.documentName}</h4>
                  <span className='document-type'>
                    {doc.type.replace('_', ' ')}
                  </span>
                </div>

                <div className='document-preview'>
                  {doc.fileFormat === 'pdf' ? (
                    <div className='pdf-preview'>
                      <span>📄 PDF Document</span>
                      <a
                        href={doc.cloudinaryUrl}
                        target='_blank'
                        rel='noopener noreferrer'
                        className='view-document-btn'
                      >
                        View Document
                      </a>
                    </div>
                  ) : (
                    <img
                      src={doc.cloudinaryUrl}
                      alt={doc.documentName}
                      className='document-image'
                    />
                  )}
                </div>

                <div className='document-status'>
                  <span className={`status-badge ${doc.verificationStatus}`}>
                    {doc.verificationStatus}
                  </span>
                  {doc.rejectionReason && (
                    <p className='rejection-reason'>
                      Reason: {doc.rejectionReason}
                    </p>
                  )}
                </div>

                <div className='document-actions'>
                  <button
                    className='btn btn-success btn-sm'
                    onClick={() =>
                      handleDocumentAction(application._id, doc._id, 'approve')
                    }
                    disabled={processing}
                  >
                    Approve
                  </button>
                  <button
                    className='btn btn-danger btn-sm'
                    onClick={() => {
                      const reason = prompt('Reason for rejection:');
                      if (reason) {
                        handleDocumentAction(
                          application._id,
                          doc._id,
                          'reject',
                          reason
                        );
                      }
                    }}
                    disabled={processing}
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p>No documents uploaded yet.</p>
        )}
      </div>

      <div className='application-actions'>
        <div className='action-buttons'>
          <button
            className='btn btn-success btn-lg'
            onClick={() => handleApplicationAction(application._id, 'approve')}
            disabled={processing}
          >
            {processing ? 'Processing...' : 'Approve Application'}
          </button>

          <button
            className='btn btn-warning btn-lg'
            onClick={() =>
              handleApplicationAction(application._id, 'request_more_info')
            }
            disabled={processing}
          >
            Request More Info
          </button>

          <button
            className='btn btn-danger btn-lg'
            onClick={() => {
              const reason = prompt('Reason for rejection:');
              if (reason) {
                handleApplicationAction(application._id, 'reject', reason);
              }
            }}
            disabled={processing}
          >
            Reject Application
          </button>
        </div>
      </div>
    </div>
  );

  if (!user || user.role !== 'admin') {
    return (
      <div className='admin-access-denied'>
        <h2>Access Denied</h2>
        <p>You need administrator privileges to access this page.</p>
      </div>
    );
  }

  return (
    <div className='admin-host-review'>
      <div className='review-header'>
        <h1>Host Application Review</h1>
        <div className='filter-controls'>
          <label>Filter by status:</label>
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className='filter-select'
          >
            <option value='pending'>Pending</option>
            <option value='under_review'>Under Review</option>
            <option value='approved'>Approved</option>
            <option value='rejected'>Rejected</option>
            <option value='all'>All Applications</option>
          </select>
        </div>
      </div>

      {selectedApplication ? (
        <ApplicationDetails application={selectedApplication} />
      ) : (
        <div className='applications-list'>
          {loading ? (
            <div className='loading'>Loading applications...</div>
          ) : applications.length > 0 ? (
            <div className='applications-grid'>
              {applications.map((application) => (
                <ApplicationCard
                  key={application._id}
                  application={application}
                />
              ))}
            </div>
          ) : (
            <div className='no-applications'>
              <p>No applications found for the selected filter.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default AdminHostReview;
