import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  User,
  Mail,
  Shield,
  Calendar,
  Sparkles,
  Sliders,
  Bell,
  HelpCircle,
  LogOut,
  CheckCircle,
  Save,
  Send,
  MessageSquare,
  Camera,
  Upload,
  Image as ImageIcon,
  RotateCcw,
  AlertCircle
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useFitness } from '../context/FitnessContext';
import { Button } from '../components/common/Button';
import { Input } from '../components/common/Input';
import { Modal } from '../components/common/Modal';
import { UserAvatar } from '../components/common/UserAvatar';

const PRESET_AVATARS = [
  {
    name: 'Athlete 1',
    url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&auto=format&fit=crop&q=80'
  },
  {
    name: 'Athlete 2',
    url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&auto=format&fit=crop&q=80'
  },
  {
    name: 'Athlete 3',
    url: 'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?w=300&auto=format&fit=crop&q=80'
  },
  {
    name: 'Athlete 4',
    url: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=300&auto=format&fit=crop&q=80'
  },
  {
    name: 'Athlete 5',
    url: 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=300&auto=format&fit=crop&q=80'
  }
];

const compressImage = (file, maxWidth = 400, maxHeight = 400, quality = 0.85) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new window.Image();
      img.src = event.target.result;
      img.onload = () => {
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > maxWidth) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          }
        } else {
          if (height > maxHeight) {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve(dataUrl);
      };
      img.onerror = (err) => reject(err);
    };
    reader.onerror = (err) => reject(err);
  });
};

export const Profile = () => {
  const navigate = useNavigate();
  const { user, updateProfile, logout } = useAuth();
  const { progressHistory } = useFitness();
  const fileInputRef = useRef(null);

  const [formData, setFormData] = useState({
    name: user?.name || '',
    email: user?.email || '',
    gender: user?.gender || '',
    dob: user?.dob || user?.dateOfBirth || '',
    height: user?.height !== null && user?.height !== undefined ? user.height : '',
    weight: user?.weight !== null && user?.weight !== undefined ? user.weight : '',
    bio: user?.bio || ''
  });

  const [isSavedAlert, setIsSavedAlert] = useState(false);
  const [saveAlertMessage, setSaveAlertMessage] = useState('Profile changes saved successfully to your account!');
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterSubscribed, setNewsletterSubscribed] = useState(false);
  const [isSupportModalOpen, setIsSupportModalOpen] = useState(false);
  const [supportMessage, setSupportMessage] = useState('');

  // Profile Photo Modal States
  const currentUserPhoto = user?.avatar || user?.profilePicture || null;
  const [isPhotoModalOpen, setIsPhotoModalOpen] = useState(false);
  const [photoPreview, setPhotoPreview] = useState(currentUserPhoto);
  const [photoUrlInput, setPhotoUrlInput] = useState('');
  const [photoError, setPhotoError] = useState('');
  const [isSavingPhoto, setIsSavingPhoto] = useState(false);

  useEffect(() => {
    if (user) {
      setFormData({
        name: user.name || '',
        email: user.email || '',
        gender: user.gender || '',
        dob: user.dob || user.dateOfBirth || '',
        height: user.height !== null && user.height !== undefined ? user.height : '',
        weight: user.weight !== null && user.weight !== undefined ? user.weight : '',
        bio: user.bio || ''
      });
    }
  }, [user]);

  const handleOpenPhotoModal = () => {
    setPhotoPreview(user?.avatar || user?.profilePicture || null);
    setPhotoUrlInput('');
    setPhotoError('');
    setIsPhotoModalOpen(true);
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setPhotoError('Please select a valid image file (PNG, JPG, WEBP).');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setPhotoError('Image file is too large. Please select an image under 10MB.');
      return;
    }

    setPhotoError('');
    try {
      const resizedBase64 = await compressImage(file, 400, 400, 0.88);
      setPhotoPreview(resizedBase64);
    } catch (err) {
      console.error('Error processing image:', err);
      setPhotoError('Could not process the selected image. Please try another one.');
    } finally {
      // Clear input so same file can be selected again if desired
      if (e.target) e.target.value = '';
    }
  };

  const handleApplyUrl = () => {
    if (!photoUrlInput.trim()) {
      setPhotoError('Please enter a valid image URL.');
      return;
    }
    setPhotoError('');
    setPhotoPreview(photoUrlInput.trim());
  };

  const handleSelectPreset = (url) => {
    setPhotoError('');
    setPhotoPreview(url);
  };

  const handleResetDefault = () => {
    setPhotoError('');
    setPhotoUrlInput('');
    setPhotoPreview(null);
  };

  const handleSavePhoto = async () => {
    setIsSavingPhoto(true);
    setPhotoError('');
    try {
      const nextPhoto = photoPreview || null;
      await updateProfile({
        avatar: nextPhoto,
        profilePicture: nextPhoto
      });
      setIsPhotoModalOpen(false);
      setSaveAlertMessage(
        nextPhoto
          ? 'Profile photo updated successfully!'
          : 'Profile photo cleared. Default avatar placeholder active.'
      );
      setIsSavedAlert(true);
      setTimeout(() => setIsSavedAlert(false), 3500);
    } catch (err) {
      console.error('Failed to update photo:', err);
      setPhotoError(
        err.response?.data?.message || 'Failed to save profile photo. Please try again.'
      );
    } finally {
      setIsSavingPhoto(false);
    }
  };

  // BMI Calculation (only when valid height and weight are provided)
  const heightNum = Number(formData.height);
  const weightNum = Number(formData.weight);
  const hasValidBmiInputs =
    formData.height !== '' &&
    formData.weight !== '' &&
    !Number.isNaN(heightNum) &&
    !Number.isNaN(weightNum) &&
    heightNum > 0 &&
    weightNum > 0;
  const bmi = hasValidBmiInputs
    ? (weightNum / Math.pow(heightNum / 100, 2)).toFixed(1)
    : null;

  const getBmiLabel = (bmiStr) => {
    const val = Number(bmiStr);
    if (val < 18.5) return 'Underweight Range';
    if (val < 25) return 'Normal & Athletic Range';
    if (val < 30) return 'Overweight Range';
    return 'High BMI Range';
  };

  const memberSinceText = user?.joinDate
    ? user.joinDate
    : user?.createdAt
      ? new Date(user.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
      : 'Recently Joined';

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    try {
      await updateProfile({
        name: formData.name,
        email: formData.email,
        gender: formData.gender || null,
        dob: formData.dob || null,
        dateOfBirth: formData.dob || null,
        height: formData.height !== '' ? Number(formData.height) : null,
        weight: formData.weight !== '' ? Number(formData.weight) : null,
        bio: formData.bio || ''
      });
      setSaveAlertMessage('Profile changes saved successfully to your account!');
      setIsSavedAlert(true);
      setTimeout(() => setIsSavedAlert(false), 3000);
    } catch (err) {
      console.error('Failed to save profile:', err);
      alert(err.response?.data?.message || 'Failed to save profile changes. Please try again.');
    }
  };

  const handleNewsletterSubmit = (e) => {
    e.preventDefault();
    if (newsletterEmail) {
      setNewsletterSubscribed(true);
      setTimeout(() => setNewsletterSubscribed(false), 4000);
      setNewsletterEmail('');
    }
  };

  const handleSupportSubmit = (e) => {
    e.preventDefault();
    alert('Thank you! Your support ticket has been dispatched to the FitNexus specialist team.');
    setIsSupportModalOpen(false);
    setSupportMessage('');
  };

  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
      {/* Top Header */}
      <div>
        <h1 style={{ fontSize: '1.65rem', fontWeight: 800 }}>Athlete Profile</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
          Manage your athletic bio, anthropometric vitals, account credentials, and support options.
        </p>
      </div>

      {isSavedAlert && (
        <div
          style={{
            background: 'rgba(16, 185, 129, 0.15)',
            border: '1px solid #10B981',
            borderRadius: 'var(--radius-md)',
            padding: '12px 18px',
            color: '#34D399',
            display: 'flex',
            alignItems: 'center',
            gap: '10px'
          }}
        >
          <CheckCircle size={18} />
          <span>{saveAlertMessage}</span>
        </div>
      )}

      {/* Main 2-Column Grid: Left Profile Card + Right Personal Info Form */}
      <div className="profile-grid">
        {/* Left Column: Profile Card + Account Shortcuts */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {/* Athlete Card */}
          <div className="profile-card">
            {/* Athlete Avatar with interactive Edit Badge & Hover */}
            <div style={{ position: 'relative', display: 'inline-block', marginBottom: '8px' }}>
              <div
                className="profile-avatar-wrap"
                style={{
                  marginBottom: 0,
                  cursor: 'pointer',
                  position: 'relative'
                }}
                onClick={handleOpenPhotoModal}
                title="Click to change profile photo"
              >
                <UserAvatar
                  src={currentUserPhoto}
                  name={formData.name || user?.name}
                  alt={formData.name || 'Athlete'}
                  size={102}
                  isOnline={false}
                  borderWidth={0}
                />
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    backgroundColor: 'rgba(6, 28, 27, 0.65)',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    opacity: 0,
                    transition: 'opacity 0.2s ease',
                    borderRadius: '50%',
                    color: '#fff',
                    gap: '4px',
                    cursor: 'pointer'
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.opacity = '1')}
                  onMouseLeave={(e) => (e.currentTarget.style.opacity = '0')}
                >
                  <Camera size={22} color="var(--primary-teal)" />
                  <span style={{ fontSize: '0.72rem', fontWeight: 600 }}>Change</span>
                </div>
              </div>

              {/* Quick Camera Action Badge */}
              <button
                type="button"
                onClick={handleOpenPhotoModal}
                title="Update Profile Photo"
                style={{
                  position: 'absolute',
                  bottom: '2px',
                  right: '2px',
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  backgroundColor: 'var(--primary-teal)',
                  color: '#061C1B',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  border: '2px solid var(--bg-card)',
                  cursor: 'pointer',
                  boxShadow: '0 2px 10px rgba(0, 0, 0, 0.5)',
                  transition: 'transform 0.15s ease',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.transform = 'scale(1.1)')}
                onMouseLeave={(e) => (e.currentTarget.style.transform = 'scale(1)')}
              >
                <Camera size={15} />
              </button>
            </div>

            {/* Change Photo Button */}
            <button
              type="button"
              onClick={handleOpenPhotoModal}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '0.78rem',
                fontWeight: 600,
                color: 'var(--primary-teal)',
                backgroundColor: 'rgba(22, 184, 176, 0.1)',
                border: '1px solid rgba(22, 184, 176, 0.3)',
                borderRadius: 'var(--radius-full)',
                padding: '4px 12px',
                marginBottom: '10px',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = 'rgba(22, 184, 176, 0.2)';
                e.currentTarget.style.borderColor = 'var(--primary-teal)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = 'rgba(22, 184, 176, 0.1)';
                e.currentTarget.style.borderColor = 'rgba(22, 184, 176, 0.3)';
              }}
            >
              <Camera size={13} />
              <span>Change Photo</span>
            </button>

            <span className="badge badge-teal" style={{ marginBottom: '8px' }}>
              <Sparkles size={12} /> {user?.membership || 'PRO Elite'}
            </span>

            <h2 style={{ fontSize: '1.35rem', fontWeight: 800, marginBottom: '2px' }}>
              {formData.name}
            </h2>
            <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              {formData.email}
            </span>

            {/* Quick Metrics (Height, Weight, BMI) */}
            <div className="profile-stats-row">
              <div className="profile-stat-col">
                <span>Height</span>
                <strong>{formData.height !== '' && formData.height !== null ? `${formData.height} cm` : '—'}</strong>
              </div>
              <div className="profile-stat-col">
                <span>Weight</span>
                <strong>{formData.weight !== '' && formData.weight !== null ? `${formData.weight} kg` : '—'}</strong>
              </div>
              <div className="profile-stat-col">
                <span>BMI</span>
                <strong style={{ color: bmi ? 'var(--primary-teal)' : 'var(--text-muted)' }}>
                  {bmi || '—'}
                </strong>
              </div>
            </div>

            <p style={{ fontSize: '0.82rem', color: formData.bio ? 'var(--text-secondary)' : 'var(--text-muted)', lineHeight: 1.5, margin: '0 0 16px' }}>
              {formData.bio ? `"${formData.bio}"` : 'Add your bio & fitness objectives in Personal Information.'}
            </p>

            <div style={{ width: '100%', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              Member since: {memberSinceText}
            </div>
          </div>

          {/* Quick Account Navigation */}
          <div className="glass-card" style={{ padding: '20px' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '14px' }}>
              Account Shortcuts
            </h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <button
                type="button"
                className="dropdown-item"
                onClick={() => navigate('/workouts/manage')}
              >
                <Sliders size={16} color="var(--primary-teal)" />
                <span>My Logged Workouts</span>
              </button>

              <button
                type="button"
                className="dropdown-item"
                onClick={() => navigate('/settings')}
              >
                <Bell size={16} color="var(--color-sky)" />
                <span>Workout & Meal Reminders</span>
              </button>

              <button
                type="button"
                className="dropdown-item"
                onClick={() => setIsSupportModalOpen(true)}
              >
                <HelpCircle size={16} color="var(--color-orange)" />
                <span>Contact Dedicated Support</span>
              </button>

              <button
                type="button"
                className="dropdown-item"
                onClick={() => {
                  logout();
                  navigate('/login');
                }}
                style={{ color: '#F87171' }}
              >
                <LogOut size={16} />
                <span>Sign Out of FitNexus</span>
              </button>
            </div>
          </div>

          {/* Newsletter Subscription Card */}
          <div className="newsletter-card">
            <h4 style={{ fontSize: '1.05rem', fontWeight: 700 }}>FitNexus Digest</h4>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
              Get cutting-edge hypertrophy science, low-carb athlete recipes, and workout programming tips weekly.
            </p>

            {newsletterSubscribed ? (
              <div style={{ color: '#34D399', fontSize: '0.85rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px' }}>
                <CheckCircle size={16} /> Subscribed to weekly digest!
              </div>
            ) : (
              <form onSubmit={handleNewsletterSubmit} style={{ display: 'flex', gap: '8px' }}>
                <input
                  type="email"
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  placeholder="athlete@domain.com"
                  required
                  className="form-input"
                  style={{ flex: 1, padding: '8px 12px', fontSize: '0.85rem' }}
                />
                <button type="submit" className="btn btn-primary btn-sm">
                  <Send size={14} />
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Right Column: Editable Personal Information Form & Weight Snapshot */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div className="glass-card" style={{ padding: '28px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 700 }}>
                Personal Information
              </h2>
              <button
                type="button"
                onClick={handleOpenPhotoModal}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '6px 14px',
                  borderRadius: 'var(--radius-md)',
                  backgroundColor: 'rgba(22, 184, 176, 0.1)',
                  border: '1px solid rgba(22, 184, 176, 0.3)',
                  color: 'var(--primary-teal)',
                  fontSize: '0.82rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = 'rgba(22, 184, 176, 0.2)';
                  e.currentTarget.style.borderColor = 'var(--primary-teal)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = 'rgba(22, 184, 176, 0.1)';
                  e.currentTarget.style.borderColor = 'rgba(22, 184, 176, 0.3)';
                }}
              >
                <Camera size={14} />
                <span>Update Photo</span>
              </button>
            </div>

            <form onSubmit={handleSaveProfile}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '18px' }}>
                <Input
                  label="Full Name"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  required
                />

                <Input
                  label="Email Address"
                  name="email"
                  type="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '18px' }}>
                <div className="form-group">
                  <label className="form-label" htmlFor="gender">Gender</label>
                  <select
                    id="gender"
                    name="gender"
                    value={formData.gender}
                    onChange={handleInputChange}
                    className="form-select"
                  >
                    <option value="">Select Gender</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Non-Binary">Non-Binary</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <Input
                  label="Date of Birth"
                  name="dob"
                  type="date"
                  value={formData.dob}
                  onChange={handleInputChange}
                  placeholder="Select Date of Birth"
                />

                <Input
                  label="Height (cm)"
                  name="height"
                  type="number"
                  value={formData.height}
                  onChange={handleInputChange}
                  placeholder="Enter Height (cm)"
                  min="100"
                  max="250"
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '18px' }}>
                <Input
                  label="Weight (kg)"
                  name="weight"
                  type="number"
                  value={formData.weight}
                  onChange={handleInputChange}
                  placeholder="Enter Weight (kg)"
                  step="0.1"
                  min="20"
                  max="400"
                />

                <div className="form-group">
                  <label className="form-label">Calculated BMI Index</label>
                  <div
                    style={{
                      background: 'var(--bg-card-secondary)',
                      border: '1px solid var(--border-color)',
                      borderRadius: 'var(--radius-md)',
                      padding: '10px 14px',
                      color: bmi ? 'var(--primary-teal)' : 'var(--text-muted)',
                      fontWeight: bmi ? 700 : 500,
                      fontSize: bmi ? '0.92rem' : '0.84rem'
                    }}
                  >
                    {bmi ? `${bmi} (${getBmiLabel(bmi)})` : 'Complete your profile to calculate BMI'}
                  </div>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="bio">Athlete Bio & Objectives</label>
                <textarea
                  id="bio"
                  name="bio"
                  value={formData.bio}
                  onChange={handleInputChange}
                  placeholder="Tell us about your fitness objectives"
                  rows={4}
                  className="form-textarea"
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '10px' }}>
                <Button variant="primary" type="submit" icon={Save}>
                  Save Profile Changes
                </Button>
              </div>
            </form>
          </div>

          {/* Recent Weight Tracking Snapshot */}
          <div className="glass-card" style={{ padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Recent Weight Tracking History</h3>
              <button
                type="button"
                style={{ fontSize: '0.8rem', color: 'var(--primary-teal)', fontWeight: 600 }}
                onClick={() => navigate('/progress')}
              >
                View Full Analytics
              </button>
            </div>

            {progressHistory.length === 0 ? (
              <div
                style={{
                  padding: '20px',
                  textAlign: 'center',
                  color: 'var(--text-muted)',
                  fontSize: '0.85rem',
                  background: 'var(--bg-card-secondary)',
                  borderRadius: 'var(--radius-md)',
                  border: '1px dashed var(--border-color)'
                }}
              >
                No weight tracking history yet. Record your first entry in Progress Analytics.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {progressHistory.slice(-4).reverse().map((rec) => (
                  <div
                    key={rec.id || rec._id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '10px 16px',
                      background: 'var(--bg-card-secondary)',
                      borderRadius: 'var(--radius-md)',
                      border: '1px solid var(--border-color)'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <Calendar size={15} color="var(--text-muted)" />
                      <span style={{ fontSize: '0.88rem', fontWeight: 600 }}>{rec.date}</span>
                    </div>

                    <div style={{ display: 'flex', gap: '16px', fontSize: '0.85rem' }}>
                      <span>Weight: <strong style={{ color: 'var(--primary-teal)' }}>{rec.weight} kg</strong></span>
                      {rec.bodyFat > 0 && <span>Body Fat: <strong style={{ color: 'var(--color-sky)' }}>{rec.bodyFat}%</strong></span>}
                      {rec.waist > 0 && <span>Waist: <strong>{rec.waist} cm</strong></span>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Update Profile Photo Modal */}
      <Modal
        isOpen={isPhotoModalOpen}
        onClose={() => setIsPhotoModalOpen(false)}
        title="Update Athlete Profile Photo"
        size="md"
        footer={
          <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', alignItems: 'center' }}>
            <Button
              variant="outline"
              size="sm"
              icon={RotateCcw}
              onClick={handleResetDefault}
              style={{ fontSize: '0.8rem' }}
            >
              Reset Default
            </Button>
            <div style={{ display: 'flex', gap: '10px' }}>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsPhotoModalOpen(false)}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                icon={Save}
                onClick={handleSavePhoto}
                disabled={isSavingPhoto}
              >
                {isSavingPhoto ? 'Saving...' : 'Save Photo'}
              </Button>
            </div>
          </div>
        }
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Circular Live Preview */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
            <div
              style={{
                width: '120px',
                height: '120px',
                borderRadius: '50%',
                border: '4px solid var(--primary-teal)',
                overflow: 'hidden',
                boxShadow: '0 0 24px rgba(22, 184, 176, 0.45)',
                backgroundColor: 'var(--bg-card-secondary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <UserAvatar
                src={photoPreview}
                name={formData.name || user?.name}
                alt="Avatar preview"
                size={112}
                isOnline={false}
                borderWidth={0}
                onImageError={() =>
                  setPhotoError('Could not load image from the provided URL.')
                }
              />
            </div>
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              Live Avatar Preview
            </span>
          </div>

          {photoError && (
            <div
              style={{
                background: 'rgba(239, 68, 68, 0.15)',
                border: '1px solid #EF4444',
                color: '#F87171',
                padding: '10px 14px',
                borderRadius: 'var(--radius-md)',
                fontSize: '0.82rem',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}
            >
              <AlertCircle size={16} />
              <span>{photoError}</span>
            </div>
          )}

          {/* Option 1: Upload from Device */}
          <div>
            <label className="form-label" style={{ marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Upload size={14} color="var(--primary-teal)" />
              <span>Upload from Computer / Phone</span>
            </label>
            <input
              type="file"
              ref={fileInputRef}
              accept="image/png, image/jpeg, image/webp"
              onChange={handleFileChange}
              style={{ display: 'none' }}
            />
            <div
              onClick={() => fileInputRef.current?.click()}
              style={{
                border: '2px dashed var(--border-color)',
                borderRadius: 'var(--radius-md)',
                padding: '20px 16px',
                textAlign: 'center',
                cursor: 'pointer',
                backgroundColor: 'rgba(22, 184, 176, 0.04)',
                transition: 'all 0.2s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = 'var(--primary-teal)';
                e.currentTarget.style.backgroundColor = 'rgba(22, 184, 176, 0.09)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = 'var(--border-color)';
                e.currentTarget.style.backgroundColor = 'rgba(22, 184, 176, 0.04)';
              }}
            >
              <Upload size={24} color="var(--primary-teal)" style={{ margin: '0 auto 8px' }} />
              <div style={{ fontSize: '0.88rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                Click to browse photo from device
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                Supports PNG, JPG, or WEBP (Automatically optimized & compressed)
              </div>
            </div>
          </div>

          {/* Option 2: Image Web URL */}
          <div>
            <label className="form-label" style={{ marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <ImageIcon size={14} color="var(--primary-teal)" />
              <span>Or Paste Image URL</span>
            </label>
            <div style={{ display: 'flex', gap: '8px' }}>
              <input
                type="url"
                value={photoUrlInput}
                onChange={(e) => setPhotoUrlInput(e.target.value)}
                placeholder="https://example.com/avatar.jpg"
                className="form-input"
                style={{ flex: 1, fontSize: '0.85rem' }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleApplyUrl();
                  }
                }}
              />
              <Button variant="outline" size="sm" onClick={handleApplyUrl}>
                Apply
              </Button>
            </div>
          </div>

          {/* Option 3: Choose Preset Avatar */}
          <div>
            <label className="form-label" style={{ marginBottom: '8px' }}>
              Or Choose an Athlete Preset
            </label>
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
              {PRESET_AVATARS.map((preset, idx) => (
                <div
                  key={idx}
                  onClick={() => handleSelectPreset(preset.url)}
                  title={preset.name}
                  style={{
                    width: '46px',
                    height: '46px',
                    borderRadius: '50%',
                    overflow: 'hidden',
                    cursor: 'pointer',
                    border: photoPreview === preset.url ? '3px solid var(--primary-teal)' : '2px solid var(--border-color)',
                    boxShadow: photoPreview === preset.url ? '0 0 10px rgba(22, 184, 176, 0.6)' : 'none',
                    transform: photoPreview === preset.url ? 'scale(1.1)' : 'scale(1)',
                    transition: 'all 0.2s ease',
                  }}
                >
                  <img
                    src={preset.url}
                    alt={preset.name}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      </Modal>

      {/* Contact Support Modal */}
      <Modal
        isOpen={isSupportModalOpen}
        onClose={() => setIsSupportModalOpen(false)}
        title="Contact FitNexus Support & Coaching"
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setIsSupportModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" icon={MessageSquare} onClick={handleSupportSubmit}>
              Submit Ticket
            </Button>
          </>
        }
      >
        <form onSubmit={handleSupportSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            Need help with workout plans, nutrition logging, or account settings? Our certified strength coaches and technical engineers are here for you.
          </p>

          <Input
            label="Subject"
            placeholder="e.g. Question regarding Macro Algorithm or Workout Routine"
            defaultValue="General Inquiries & Feedback"
            required
          />

          <div className="form-group">
            <label className="form-label">Message Details</label>
            <textarea
              value={supportMessage}
              onChange={(e) => setSupportMessage(e.target.value)}
              placeholder="Describe your issue or coaching inquiry in detail..."
              required
              rows={4}
              className="form-textarea"
            />
          </div>
        </form>
      </Modal>
    </div>
  );
};
