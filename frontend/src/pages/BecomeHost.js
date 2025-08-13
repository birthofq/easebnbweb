import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const BecomeHost = () => {
  const navigate = useNavigate();
  const { user, updateUser } = useAuth();
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [hostData, setHostData] = useState({
    phoneNumber: '',
    about: '',
    bankDetails: {
      accountNumber: '',
      routingNumber: '',
      accountHolderName: '',
      bankName: '',
    },
    documents: [],
    address: {
      street: '',
      city: '',
      state: '',
      zipCode: '',
      country: '',
    },
    emergencyContact: {
      name: '',
      phone: '',
      relationship: '',
    },
  });

  const handleInputChange = (e) => {
    const { name, value } = e.target;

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

  const handleDocumentUpload = (e) => {
    const files = Array.from(e.target.files);
    // In a real app, you'd upload these to a cloud service
    const documentUrls = files.map((file) => ({
      name: file.name,
      type: file.type,
      url: URL.createObjectURL(file), // Temporary URL for demo
    }));

    setHostData((prev) => ({
      ...prev,
      documents: [...prev.documents, ...documentUrls],
    }));
  };

  const removeDocument = (index) => {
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      // Submit host application
      const response = await fetch('/api/users/become-host', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify(hostData),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to submit host application');
      }

      // Update user context
      await updateUser();

      // Navigate to success page or dashboard
      navigate('/dashboard', {
        state: { message: 'Host application submitted successfully!' },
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
              Tell us a bit about yourself to help guests get to know you
              better.
            </p>

            <div className='form-group'>
              <label htmlFor='phoneNumber'>Phone Number</label>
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
              <label htmlFor='about'>About You</label>
              <textarea
                id='about'
                name='about'
                value={hostData.about}
                onChange={handleInputChange}
                rows='6'
                placeholder='Tell guests about yourself, your hosting style, and what makes your place special...'
                required
              />
            </div>

            <div className='form-section'>
              <h3>Address Information</h3>
              <div className='form-group'>
                <label htmlFor='street'>Street Address</label>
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
                  <label htmlFor='city'>City</label>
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
                  <label htmlFor='state'>State/Province</label>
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
                    required
                  />
                </div>

                <div className='form-group'>
                  <label htmlFor='country'>Country</label>
                  <input
                    type='text'
                    id='country'
                    name='address.country'
                    value={hostData.address.country}
                    onChange={handleInputChange}
                    required
                  />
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
              We need your banking information to process payments. All
              information is encrypted and secure.
            </p>

            <div className='form-group'>
              <label htmlFor='accountHolderName'>Account Holder Name</label>
              <input
                type='text'
                id='accountHolderName'
                name='bankDetails.accountHolderName'
                value={hostData.bankDetails.accountHolderName}
                onChange={handleInputChange}
                required
              />
            </div>

            <div className='form-group'>
              <label htmlFor='bankName'>Bank Name</label>
              <input
                type='text'
                id='bankName'
                name='bankDetails.bankName'
                value={hostData.bankDetails.bankName}
                onChange={handleInputChange}
                required
              />
            </div>

            <div className='form-row'>
              <div className='form-group'>
                <label htmlFor='accountNumber'>Account Number</label>
                <input
                  type='text'
                  id='accountNumber'
                  name='bankDetails.accountNumber'
                  value={hostData.bankDetails.accountNumber}
                  onChange={handleInputChange}
                  required
                />
              </div>

              <div className='form-group'>
                <label htmlFor='routingNumber'>Routing Number</label>
                <input
                  type='text'
                  id='routingNumber'
                  name='bankDetails.routingNumber'
                  value={hostData.bankDetails.routingNumber}
                  onChange={handleInputChange}
                  required
                />
              </div>
            </div>
          </div>
        );

      case 3:
        return (
          <div className='step-content'>
            <h2>Emergency Contact</h2>
            <p className='step-description'>
              Provide an emergency contact in case we need to reach someone on
              your behalf.
            </p>

            <div className='form-group'>
              <label htmlFor='emergencyName'>Contact Name</label>
              <input
                type='text'
                id='emergencyName'
                name='emergencyContact.name'
                value={hostData.emergencyContact.name}
                onChange={handleInputChange}
                required
              />
            </div>

            <div className='form-row'>
              <div className='form-group'>
                <label htmlFor='emergencyPhone'>Phone Number</label>
                <input
                  type='tel'
                  id='emergencyPhone'
                  name='emergencyContact.phone'
                  value={hostData.emergencyContact.phone}
                  onChange={handleInputChange}
                  required
                />
              </div>

              <div className='form-group'>
                <label htmlFor='relationship'>Relationship</label>
                <select
                  id='relationship'
                  name='emergencyContact.relationship'
                  value={hostData.emergencyContact.relationship}
                  onChange={handleInputChange}
                  required
                >
                  <option value=''>Select relationship</option>
                  <option value='spouse'>Spouse</option>
                  <option value='parent'>Parent</option>
                  <option value='sibling'>Sibling</option>
                  <option value='child'>Child</option>
                  <option value='friend'>Friend</option>
                  <option value='other'>Other</option>
                </select>
              </div>
            </div>
          </div>
        );

      case 4:
        return (
          <div className='step-content'>
            <h2>Document Verification</h2>
            <p className='step-description'>
              Upload required documents for identity verification. Accepted
              formats: PDF, JPG, PNG
            </p>

            <div className='form-group'>
              <label htmlFor='documents'>Upload Documents</label>
              <input
                type='file'
                id='documents'
                multiple
                accept='.pdf,.jpg,.jpeg,.png'
                onChange={handleDocumentUpload}
              />
              <small className='form-help'>
                Required: Government ID, Proof of Address. Optional: Business
                License (if applicable)
              </small>
            </div>

            {hostData.documents.length > 0 && (
              <div className='documents-list'>
                <h4>Uploaded Documents:</h4>
                {hostData.documents.map((doc, index) => (
                  <div key={index} className='document-item'>
                    <span>{doc.name}</span>
                    <button
                      type='button'
                      onClick={() => removeDocument(index)}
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
                  <li>Maintain your property in good condition</li>
                  <li>Respond to guest inquiries within 24 hours</li>
                  <li>Follow all local laws and regulations</li>
                  <li>Pay applicable taxes on your earnings</li>
                  <li>Provide a safe and welcoming environment for guests</li>
                </ul>
              </div>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className='become-host'>
      <div className='become-host-header'>
        <h1>Become a Host</h1>
        <p>Share your space and start earning extra income</p>
      </div>

      <div className='progress-bar'>
        <div className='progress-steps'>
          {[1, 2, 3, 4].map((step) => (
            <div
              key={step}
              className={`progress-step ${currentStep >= step ? 'active' : ''}`}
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
          style={{ width: `${(currentStep / 4) * 100}%` }}
        ></div>
      </div>

      {error && <div className='error-message'>{error}</div>}

      <form
        onSubmit={currentStep === 4 ? handleSubmit : (e) => e.preventDefault()}
      >
        {renderStep()}

        <div className='form-navigation'>
          {currentStep > 1 && (
            <button
              type='button'
              onClick={prevStep}
              className='nav-btn prev-btn'
            >
              Previous
            </button>
          )}

          {currentStep < 4 ? (
            <button
              type='button'
              onClick={nextStep}
              className='nav-btn next-btn'
            >
              Next
            </button>
          ) : (
            <button
              type='submit'
              disabled={loading}
              className='nav-btn submit-btn'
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
