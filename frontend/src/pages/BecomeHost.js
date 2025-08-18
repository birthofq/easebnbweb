// frontend/src/pages/BecomeHost.js - Enhanced with Cloudinary integration
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const BecomeHost = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  // Refresh user data from server
  const refreshUserData = async () => {
    try {
      const response = await fetch('/api/auth/me', {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
      });

      if (response.ok) {
        const userData = await response.json();
        // If your AuthContext has a way to update user, use it
        // Otherwise, we'll just refresh the page to get updated data
        console.log('User data refreshed:', userData);
        return userData;
      }
    } catch (error) {
      console.error('Error refreshing user data:', error);
    }
    return null;
  };

  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [uploadingDocuments, setUploadingDocuments] = useState(false);
  const [error, setError] = useState('');
  const [applicationStatus, setApplicationStatus] = useState(null);
  const [initialLoading, setInitialLoading] = useState(true);

  const [hostData, setHostData] = useState({
    phoneNumber: '',
    about: '',
    bankDetails: {
      accountNumber: '',
      routingNumber: '',
      accountHolderName: '',
      bankName: '',
      bankCode: '',
      accountType: 'checking',
    },
    documents: [],
    uploadedDocuments: [], // Track documents uploaded to server
    address: {
      street: '',
      city: '',
      state: '',
      zipCode: '',
      country: 'Nigeria',
    },
    emergencyContact: {
      name: '',
      phone: '',
      relationship: '',
      email: '',
    },
    hostProfile: {
      languages: [],
      languagesInput: '', // Store raw input for languages
      responseTime: '',
      hostingExperience: 'new',
      specializations: [],
      hostingStyle: '',
    },
    taxInfo: {
      taxId: '',
      businessName: '',
      businessType: 'individual',
    },
    agreementAccepted: false,
  });

  // Fetch application status on component mount
  useEffect(() => {
    fetchApplicationStatus();
  }, []);

  const fetchApplicationStatus = async () => {
    try {
      setInitialLoading(true); // Start loading

      const response = await fetch('/api/users/host-application-status', {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setApplicationStatus(data);

        // If user has existing application, populate form
        if (
          data.hostApplicationStatus === 'pending' ||
          data.hostApplicationStatus === 'under_review'
        ) {
          console.log('Application already submitted:', data);
        }
      }
    } catch (error) {
      console.error('Error fetching application status:', error);
      setError('Failed to load application status');
    } finally {
      setInitialLoading(false); // End loading regardless of success/failure
    }
  };

  // Show loading spinner while fetching initial data
  if (initialLoading) {
    return (
      <div className='application'>
        <div className='loading-container'>
          <div className='loading-spinner'>
            <div className='spinner'></div>
          </div>
          <p>Loading your application status...</p>
        </div>
      </div>
    );
  }

  // Show different UI if application is already submitted
  if (
    applicationStatus &&
    (applicationStatus.hostApplicationStatus === 'pending' ||
      applicationStatus.hostApplicationStatus === 'under_review')
  ) {
    return (
      <div className='become-host'>
        <div className='application-status-container'>
          <div className='status-header'>
            <h1>Host Application Status</h1>
            <div className='status-badge pending'>
              {applicationStatus.hostApplicationStatus === 'pending'
                ? 'Pending Review'
                : 'Under Review'}
            </div>
          </div>

          <div className='status-card'>
            <div className='status-icon'>
              <svg
                width='64'
                height='64'
                viewBox='0 0 24 24'
                fill='none'
                xmlns='http://www.w3.org/2000/svg'
              >
                <circle
                  cx='12'
                  cy='12'
                  r='10'
                  stroke='#f59e0b'
                  strokeWidth='2'
                />
                <path
                  d='M12 6v6l4 2'
                  stroke='#f59e0b'
                  strokeWidth='2'
                  strokeLinecap='round'
                  strokeLinejoin='round'
                />
              </svg>
            </div>

            <h2>Application Under Review</h2>
            <p>
              Your host application was submitted on{' '}
              {new Date(applicationStatus.applicationDate).toLocaleDateString()}
            </p>
            <p>
              We'll review your application and get back to you within 2-3
              business days.
            </p>

            {applicationStatus.applicationProgress && (
              <div className='progress-section'>
                <h3>Application Progress</h3>
                <div className='status-progress-bar'>
                  <div
                    className='progress-fill'
                    style={{
                      width: `${applicationStatus.applicationProgress}%`,
                    }}
                  ></div>
                </div>
                <p>{applicationStatus.applicationProgress}% Complete</p>
              </div>
            )}

            {applicationStatus.documents &&
              applicationStatus.documents.length > 0 && (
                <div className='documents-section'>
                  <h3>Uploaded Documents</h3>
                  <ul className='uploaded-docs'>
                    {applicationStatus.documents.map((doc) => (
                      <li key={doc.id} className='doc-status'>
                        <span className='document-name'>
                          {doc.documentName}
                        </span>
                        <span className={`status ${doc.verificationStatus}`}>
                          {doc.verificationStatus}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

            <div className='form-navigation'>
              <button
                onClick={() => navigate('/dashboard')}
                className='btn btn-secondary'
              >
                Return to Dashboard
              </button>
              <button
                onClick={fetchApplicationStatus}
                className='btn btn-primary'
                disabled={loading}
              >
                {loading ? 'Refreshing...' : 'Refresh Status'}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Show rejection message if application was rejected
  if (
    applicationStatus &&
    applicationStatus.hostApplicationStatus === 'rejected'
  ) {
    return (
      <div className='become-host'>
        <div className='application-status-container'>
          <div className='status-header'>
            <h1>Host Application Status</h1>
            <div className='status-badge rejected'>Rejected</div>
          </div>

          <div className='status-card'>
            <div className='status-icon'>
              <svg
                width='64'
                height='64'
                viewBox='0 0 24 24'
                fill='none'
                xmlns='http://www.w3.org/2000/svg'
              >
                <circle
                  cx='12'
                  cy='12'
                  r='10'
                  stroke='#ef4444'
                  strokeWidth='2'
                />
                <path
                  d='M15 9l-6 6M9 9l6 6'
                  stroke='#ef4444'
                  strokeWidth='2'
                  strokeLinecap='round'
                  strokeLinejoin='round'
                />
              </svg>
            </div>

            <h2>Application Not Approved</h2>
            <p>
              Unfortunately, your host application was not approved at this
              time.
            </p>

            {applicationStatus.rejectionReason && (
              <div className='rejection-reason'>
                <h3>Reason:</h3>
                <p>{applicationStatus.rejectionReason}</p>
              </div>
            )}

            <div className='status-actions'>
              <button
                onClick={() => {
                  setApplicationStatus(null);
                  setCurrentStep(1);
                }}
                className='btn btn-primary'
              >
                Apply Again
              </button>
              <button
                onClick={() => navigate('/dashboard')}
                className='btn btn-secondary'
              >
                Return to Dashboard
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // If user is already a host, redirect
  if (user && user.isHost) {
    navigate('/my-properties');
    return null;
  }

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;

    if (type === 'checkbox') {
      setHostData((prev) => ({
        ...prev,
        [name]: checked,
      }));
      return;
    }

    if (name.includes('.')) {
      const [parent, child] = name.split('.');
      setHostData((prev) => ({
        ...prev,
        [parent]: {
          ...prev[parent],
          [child]: value,
        },
      }));
    } else {
      setHostData((prev) => ({
        ...prev,
        [name]: value,
      }));
    }
  };

  const handleLanguagesInputChange = (e) => {
    const { value } = e.target;

    // Store the raw input value
    setHostData((prev) => ({
      ...prev,
      hostProfile: {
        ...prev.hostProfile,
        languagesInput: value,
        // Parse languages when there's a comma or when field loses focus
        languages: value
          .split(',')
          .map((lang) => lang.trim())
          .filter((lang) => lang.length > 0),
      },
    }));
  };

  const handleLanguagesBlur = (e) => {
    const { value } = e.target;

    // Final parsing when user finishes typing
    const languages = value
      .split(',')
      .map((lang) => lang.trim())
      .filter((lang) => lang.length > 0);

    setHostData((prev) => ({
      ...prev,
      hostProfile: {
        ...prev.hostProfile,
        languages: languages,
      },
    }));
  };

  const handleDocumentUpload = async (e) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;

    setUploadingDocuments(true);
    setError('');

    try {
      const formData = new FormData();
      const documentTypes = [];

      files.forEach((file, index) => {
        formData.append('documents', file);
        // You can implement logic to detect document type based on filename
        // or add a separate UI for users to specify document types
        const documentType = getDocumentType(file.name);
        documentTypes.push(documentType);
      });

      formData.append('documentTypes', JSON.stringify(documentTypes));

      const response = await fetch('/api/users/upload-documents', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to upload documents');
      }

      // Update uploaded documents
      setHostData((prev) => ({
        ...prev,
        uploadedDocuments: [
          ...prev.uploadedDocuments,
          ...data.documents.map((doc) => ({
            ...doc,
            id: doc.id || doc._id, // Ensure we have an id field
          })),
        ],
      }));

      // Clear the file input
      e.target.value = '';

      console.log('Documents uploaded successfully:', data.documents);
    } catch (error) {
      console.error('Document upload error:', error);
      setError(`Document upload failed: ${error.message}`);
    } finally {
      setUploadingDocuments(false);
    }
  };

  // Helper function to determine document type based on filename
  const getDocumentType = (filename) => {
    const lowerName = filename.toLowerCase();

    if (
      lowerName.includes('id') ||
      lowerName.includes('passport') ||
      lowerName.includes('license')
    ) {
      return 'government_id';
    } else if (
      lowerName.includes('address') ||
      lowerName.includes('utility') ||
      lowerName.includes('bill')
    ) {
      return 'proof_of_address';
    } else if (
      lowerName.includes('business') ||
      lowerName.includes('license')
    ) {
      return 'business_license';
    }

    return 'government_id'; // default
  };

  const removeUploadedDocument = async (documentId, fallbackIndex) => {
    try {
      // If we have a documentId, try to delete from server
      if (documentId) {
        const response = await fetch(`/api/users/documents/${documentId}`, {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${localStorage.getItem('token')}`,
          },
        });

        if (!response.ok) {
          const data = await response.json();
          throw new Error(data.message || 'Failed to delete document');
        }

        // Remove from local state by documentId
        setHostData((prev) => ({
          ...prev,
          uploadedDocuments: prev.uploadedDocuments.filter(
            (doc) => (doc.id || doc._id) !== documentId
          ),
        }));
      } else {
        // Fallback: remove by index if no documentId
        setHostData((prev) => ({
          ...prev,
          uploadedDocuments: prev.uploadedDocuments.filter(
            (_, index) => index !== fallbackIndex
          ),
        }));
      }

      console.log('Document removed successfully');
    } catch (error) {
      console.error('Error deleting document:', error);
      setError(`Failed to delete document: ${error.message}`);

      // If server deletion failed, still try to remove from local state as fallback
      if (fallbackIndex !== undefined) {
        setHostData((prev) => ({
          ...prev,
          uploadedDocuments: prev.uploadedDocuments.filter(
            (_, index) => index !== fallbackIndex
          ),
        }));
      }
    }
  };

  const removeLocalDocument = (index) => {
    setHostData((prev) => ({
      ...prev,
      documents: prev.documents.filter((_, i) => i !== index),
    }));
  };

  const nextStep = () => {
    if (currentStep < 4) {
      setCurrentStep((prev) => prev + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep((prev) => prev - 1);
    }
  };

  const validateCurrentStep = () => {
    switch (currentStep) {
      case 1:
        return (
          hostData.phoneNumber &&
          hostData.about &&
          hostData.address.street &&
          hostData.address.city &&
          hostData.address.state
        );
      case 2:
        return (
          hostData.bankDetails.accountHolderName &&
          hostData.bankDetails.bankName &&
          hostData.bankDetails.accountNumber
        );
      case 3:
        return (
          hostData.emergencyContact.name &&
          hostData.emergencyContact.phone &&
          hostData.emergencyContact.relationship
        );
      case 4:
        return (
          hostData.uploadedDocuments.length > 0 && hostData.agreementAccepted
        );
      default:
        return true;
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      // Validate all required fields
      if (!validateCurrentStep()) {
        throw new Error('Please fill in all required fields');
      }

      // Submit host application with enhanced data
      const response = await fetch('/api/users/become-host', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({
          ...hostData,
          // Include uploaded document references
          documents: hostData.uploadedDocuments,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to submit host application');
      }

      // Update user context
      await updateUser();

      // Navigate to success page or dashboard
      navigate('/dashboard', {
        state: {
          message:
            'Host application submitted successfully! We will review your application and get back to you within 2-3 business days.',
          type: 'success',
        },
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const renderStep = () => {
    switch (currentStep) {
      case 1:
        return (
          <div className='step-content'>
            <h2>Personal Information</h2>
            <p className='step-description'>
              Tell us about yourself and provide your contact information.
            </p>

            <div className='form-group'>
              <label htmlFor='phoneNumber'>Phone Number *</label>
              <input
                type='tel'
                id='phoneNumber'
                name='phoneNumber'
                value={hostData.phoneNumber}
                onChange={handleInputChange}
                required
                placeholder='+234 xxx xxx xxxx'
              />
            </div>

            <div className='form-group'>
              <label htmlFor='about'>About You *</label>
              <textarea
                id='about'
                name='about'
                value={hostData.about}
                onChange={handleInputChange}
                rows='6'
                placeholder='Tell guests about yourself, your hosting style, and what makes your place special...'
                required
                maxLength={1000}
              />
              <small className='form-help'>
                {hostData.about.length}/1000 characters
              </small>
            </div>

            <div className='form-section'>
              <h3>Address Information</h3>
              <div className='form-group'>
                <label htmlFor='street'>Street Address *</label>
                <input
                  type='text'
                  id='street'
                  name='address.street'
                  value={hostData.address.street}
                  onChange={handleInputChange}
                  required
                />
              </div>

              <div className='form-row'>
                <div className='form-group'>
                  <label htmlFor='city'>City *</label>
                  <input
                    type='text'
                    id='city'
                    name='address.city'
                    value={hostData.address.city}
                    onChange={handleInputChange}
                    required
                  />
                </div>

                <div className='form-group'>
                  <label htmlFor='state'>State/Province *</label>
                  <input
                    type='text'
                    id='state'
                    name='address.state'
                    value={hostData.address.state}
                    onChange={handleInputChange}
                    required
                  />
                </div>
              </div>

              <div className='form-row'>
                <div className='form-group'>
                  <label htmlFor='zipCode'>ZIP/Postal Code</label>
                  <input
                    type='text'
                    id='zipCode'
                    name='address.zipCode'
                    value={hostData.address.zipCode}
                    onChange={handleInputChange}
                  />
                </div>

                <div className='form-group'>
                  <label htmlFor='country'>Country</label>
                  <select
                    id='country'
                    name='address.country'
                    value={hostData.address.country}
                    onChange={handleInputChange}
                  >
                    <option value='Nigeria'>Nigeria</option>
                    <option value='Ghana'>Ghana</option>
                    <option value='Kenya'>Kenya</option>
                    <option value='South Africa'>South Africa</option>
                    <option value='Other'>Other</option>
                  </select>
                </div>
              </div>
            </div>

            <div className='form-section'>
              <h3>Host Profile (Optional)</h3>
              <div className='form-group'>
                <label htmlFor='languages'>Languages Spoken</label>
                <input
                  type='text'
                  id='languages'
                  value={hostData.hostProfile.languagesInput}
                  onChange={handleLanguagesInputChange}
                  onBlur={handleLanguagesBlur}
                  placeholder='English, French, Spanish (comma-separated)'
                />
                {hostData.hostProfile.languages.length > 0 && (
                  <small className='form-help'>
                    Languages: {hostData.hostProfile.languages.join(', ')}
                  </small>
                )}
              </div>

              <div className='form-row'>
                <div className='form-group'>
                  <label htmlFor='responseTime'>Typical Response Time</label>
                  <select
                    id='responseTime'
                    name='hostProfile.responseTime'
                    value={hostData.hostProfile.responseTime}
                    onChange={handleInputChange}
                  >
                    <option value=''>Select response time</option>
                    <option value='within_hour'>Within an hour</option>
                    <option value='few_hours'>A few hours</option>
                    <option value='day'>Within a day</option>
                  </select>
                </div>

                <div className='form-group'>
                  <label htmlFor='hostingExperience'>Hosting Experience</label>
                  <select
                    id='hostingExperience'
                    name='hostProfile.hostingExperience'
                    value={hostData.hostProfile.hostingExperience}
                    onChange={handleInputChange}
                  >
                    <option value='new'>New to hosting</option>
                    <option value='experienced'>Experienced host</option>
                    <option value='superhost'>Superhost level</option>
                  </select>
                </div>
              </div>
            </div>
          </div>
        );

      case 2:
        return (
          <div className='step-content'>
            <h2>Bank Details</h2>
            <p className='step-description'>
              Provide your bank account information for receiving payments. This
              information is encrypted and secure.
            </p>

            <div className='form-group'>
              <label htmlFor='accountHolderName'>Account Holder Name *</label>
              <input
                type='text'
                id='accountHolderName'
                name='bankDetails.accountHolderName'
                value={hostData.bankDetails.accountHolderName}
                onChange={handleInputChange}
                required
                placeholder='Full name as it appears on your bank account'
              />
            </div>

            <div className='form-row'>
              <div className='form-group'>
                <label htmlFor='bankName'>Bank Name *</label>
                <input
                  type='text'
                  id='bankName'
                  name='bankDetails.bankName'
                  value={hostData.bankDetails.bankName}
                  onChange={handleInputChange}
                  required
                  placeholder='e.g., First Bank, GTBank, Access Bank'
                />
              </div>

              <div className='form-group'>
                <label htmlFor='accountType'>Account Type</label>
                <select
                  id='accountType'
                  name='bankDetails.accountType'
                  value={hostData.bankDetails.accountType}
                  onChange={handleInputChange}
                >
                  <option value='checking'>Checking/Current</option>
                  <option value='savings'>Savings</option>
                  <option value='business'>Business</option>
                </select>
              </div>
            </div>

            <div className='form-row'>
              <div className='form-group'>
                <label htmlFor='accountNumber'>Account Number *</label>
                <input
                  type='text'
                  id='accountNumber'
                  name='bankDetails.accountNumber'
                  value={hostData.bankDetails.accountNumber}
                  onChange={handleInputChange}
                  required
                  placeholder='10-digit account number'
                />
              </div>

              <div className='form-group'>
                <label htmlFor='bankCode'>Bank Code (Optional)</label>
                <input
                  type='text'
                  id='bankCode'
                  name='bankDetails.bankCode'
                  value={hostData.bankDetails.bankCode}
                  onChange={handleInputChange}
                  placeholder='Bank sort code (if known)'
                />
              </div>
            </div>

            <div className='form-section'>
              <h3>Tax Information (Optional)</h3>
              <div className='form-row'>
                <div className='form-group'>
                  <label htmlFor='taxId'>Tax ID / TIN</label>
                  <input
                    type='text'
                    id='taxId'
                    name='taxInfo.taxId'
                    value={hostData.taxInfo.taxId}
                    onChange={handleInputChange}
                    placeholder='Your tax identification number'
                  />
                </div>

                <div className='form-group'>
                  <label htmlFor='businessType'>Business Type</label>
                  <select
                    id='businessType'
                    name='taxInfo.businessType'
                    value={hostData.taxInfo.businessType}
                    onChange={handleInputChange}
                  >
                    <option value='individual'>Individual</option>
                    <option value='sole_proprietorship'>
                      Sole Proprietorship
                    </option>
                    <option value='partnership'>Partnership</option>
                    <option value='corporation'>Corporation</option>
                    <option value='llc'>LLC</option>
                  </select>
                </div>
              </div>

              {hostData.taxInfo.businessType !== 'individual' && (
                <div className='form-group'>
                  <label htmlFor='businessName'>Business Name</label>
                  <input
                    type='text'
                    id='businessName'
                    name='taxInfo.businessName'
                    value={hostData.taxInfo.businessName}
                    onChange={handleInputChange}
                    placeholder='Your registered business name'
                  />
                </div>
              )}
            </div>

            <div className='security-notice'>
              <p>
                🔒 Your bank details are encrypted and stored securely. We use
                industry-standard encryption to protect your financial
                information.
              </p>
            </div>
          </div>
        );

      case 3:
        return (
          <div className='step-content'>
            <h2>Emergency Contact</h2>
            <p className='step-description'>
              Provide emergency contact information for safety and security
              purposes.
            </p>

            <div className='form-group'>
              <label htmlFor='emergencyName'>Contact Name *</label>
              <input
                type='text'
                id='emergencyName'
                name='emergencyContact.name'
                value={hostData.emergencyContact.name}
                onChange={handleInputChange}
                required
                placeholder='Full name of emergency contact'
              />
            </div>

            <div className='form-row'>
              <div className='form-group'>
                <label htmlFor='emergencyPhone'>Phone Number *</label>
                <input
                  type='tel'
                  id='emergencyPhone'
                  name='emergencyContact.phone'
                  value={hostData.emergencyContact.phone}
                  onChange={handleInputChange}
                  required
                  placeholder='+234 xxx xxx xxxx'
                />
              </div>

              <div className='form-group'>
                <label htmlFor='emergencyEmail'>Email Address</label>
                <input
                  type='email'
                  id='emergencyEmail'
                  name='emergencyContact.email'
                  value={hostData.emergencyContact.email}
                  onChange={handleInputChange}
                  placeholder='emergency@example.com'
                />
              </div>
            </div>

            <div className='form-group'>
              <label htmlFor='relationship'>Relationship *</label>
              <select
                id='relationship'
                name='emergencyContact.relationship'
                value={hostData.emergencyContact.relationship}
                onChange={handleInputChange}
                required
              >
                <option value=''>Select relationship</option>
                <option value='spouse'>Spouse/Partner</option>
                <option value='parent'>Parent</option>
                <option value='sibling'>Sibling</option>
                <option value='child'>Child</option>
                <option value='friend'>Friend</option>
                <option value='other'>Other</option>
              </select>
            </div>
          </div>
        );

      case 4:
        return (
          <div className='step-content'>
            <h2>Document Verification</h2>
            <p className='step-description'>
              Upload required documents for identity verification. Accepted
              formats: PDF, JPG, PNG (Max 5MB each)
            </p>

            <div className='form-group'>
              <label htmlFor='documents'>Upload Documents *</label>
              <input
                type='file'
                id='documents'
                multiple
                accept='.pdf,.jpg,.jpeg,.png'
                onChange={handleDocumentUpload}
                disabled={uploadingDocuments}
              />
              <small className='form-help'>
                Required: Government ID, Proof of Address. Optional: Business
                License (if applicable)
              </small>
              {uploadingDocuments && (
                <p className='uploading-text'>Uploading documents...</p>
              )}
            </div>

            {hostData.uploadedDocuments.length > 0 && (
              <div className='documents-list'>
                <h4>Uploaded Documents:</h4>
                {hostData.uploadedDocuments.map((doc, index) => (
                  <div
                    key={doc.id || doc._id || index}
                    className='document-item'
                  >
                    <div className='document-info'>
                      <span className='document-name'>{doc.documentName}</span>
                      <span className='document-type'>
                        {doc.type.replace('_', ' ')}
                      </span>
                      <span
                        className={`verification-status ${doc.verificationStatus}`}
                      >
                        {doc.verificationStatus}
                      </span>
                    </div>
                    <button
                      type='button'
                      onClick={() =>
                        removeUploadedDocument(doc.id || doc._id, index)
                      }
                      className='remove-doc-btn'
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className='terms-section'>
              <h3>Host Agreement</h3>
              <div className='terms-content'>
                <h4>By becoming a host, you agree to:</h4>
                <ul>
                  <li>Provide accurate property information and photos</li>
                  <li>
                    Maintain your property in good condition and cleanliness
                  </li>
                  <li>Respond to guest inquiries within 24 hours</li>
                  <li>
                    Follow all local laws, regulations, and safety requirements
                  </li>
                  <li>Pay applicable taxes on your earnings</li>
                  <li>
                    Provide a safe, welcoming, and non-discriminatory
                    environment
                  </li>
                  <li>
                    Comply with Khomphy's terms of service and community
                    standards
                  </li>
                  <li>
                    Maintain accurate calendar availability and honor confirmed
                    bookings
                  </li>
                </ul>
              </div>

              <div className='agreement-checkbox'>
                <label>
                  <input
                    type='checkbox'
                    name='agreementAccepted'
                    checked={hostData.agreementAccepted}
                    onChange={handleInputChange}
                    required
                  />
                  I have read and agree to the Host Agreement and Terms of
                  Service *
                </label>
              </div>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  // Show different UI if application is already submitted
  // if (
  //   applicationStatus &&
  //   applicationStatus.hostApplicationStatus === 'pending'
  // ) {
  //   return (
  //     <div className='become-host'>
  //       <div className='application-status-container'>
  //         <h1>Host Application Status</h1>
  //         <div className='status-card'>
  //           <h2>Application Under Review</h2>
  //           <p>
  //             Your host application was submitted on{' '}
  //             {new Date(applicationStatus.applicationDate).toLocaleDateString()}
  //           </p>
  //           <p>
  //             We'll review your application and get back to you within 2-3
  //             business days.
  //           </p>

  //           <div className='progress-summary'>
  //             <h3>
  //               Application Progress: {applicationStatus.applicationProgress}%
  //             </h3>
  //             <div className='uploaded-docs'>
  //               <h4>
  //                 Documents Uploaded: {applicationStatus.documentsUploaded}
  //               </h4>
  //               {applicationStatus.documents.map((doc, index) => (
  //                 <div key={index} className='doc-status'>
  //                   <span>{doc.documentName}</span>
  //                   <span className={`status ${doc.verificationStatus}`}>
  //                     {doc.verificationStatus}
  //                   </span>
  //                 </div>
  //               ))}
  //             </div>
  //           </div>
  //         </div>
  //       </div>
  //     </div>
  //   );
  // }

  return (
    <div className='become-host'>
      <div className='become-host-header'>
        <h1>Become a Host</h1>
        <p>Share your space and start earning extra income</p>
      </div>

      {error && (
        <div className='error-message'>
          <p>{error}</p>
        </div>
      )}

      <div className='progress-bar'>
        <div className='progress-steps'>
          {[1, 2, 3, 4].map((step) => (
            <div
              key={step}
              className={`progress-step ${
                currentStep >= step ? 'active' : ''
              } ${currentStep === step ? 'current' : ''}`}
            >
              <div className='step-number'>{step}</div>
              <div className='step-label'>
                {step === 1 && 'Personal Info'}
                {step === 2 && 'Bank Details'}
                {step === 3 && 'Emergency Contact'}
                {step === 4 && 'Verification'}
              </div>
            </div>
          ))}
        </div>
        <div
          className='progress-fill'
          style={{ '--progress-width': `${(currentStep / 4) * 100}%` }}
        ></div>
      </div>

      <form onSubmit={handleSubmit}>
        {renderStep()}

        <div className='form-navigation'>
          {currentStep > 1 && (
            <button
              type='button'
              onClick={prevStep}
              className='btn btn-secondary'
              disabled={loading}
            >
              Previous
            </button>
          )}

          {currentStep < 4 ? (
            <button
              type='button'
              onClick={nextStep}
              className='btn btn-primary'
              disabled={!validateCurrentStep()}
            >
              Next
            </button>
          ) : (
            <button
              type='submit'
              className='btn btn-primary'
              disabled={loading || !validateCurrentStep()}
            >
              {loading ? 'Submitting...' : 'Submit Application'}
            </button>
          )}
        </div>
      </form>
    </div>
  );
};

export default BecomeHost;
