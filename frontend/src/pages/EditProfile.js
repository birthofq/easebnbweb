import { useNavigate } from 'react-router-dom';
import ProfileManagement from '../components/ProfileManagement';
import { useAuth } from '../context/AuthContext';

const EditProfile = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  // Redirect to login if not authenticated
  if (!user) {
    navigate('/login');
    return null;
  }

  return (
    <div className='edit-profile-page'>
      <div className='edit-profile-container'>
        <div className='page-header'>
          <div className='page-header-content'>
            <div className='header-info'>
              <h1 className='page-title'>Edit Profile</h1>
              <p className='page-subtitle'>
                Update your personal information and preferences
              </p>
            </div>
          </div>
        </div>

        {/* Use existing ProfileManagement component with default editing mode */}
        <div className='profile-management-wrapper'>
          <ProfileManagement defaultEditMode={true} />
        </div>
      </div>
    </div>
  );
};

export default EditProfile;
