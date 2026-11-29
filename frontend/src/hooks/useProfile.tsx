import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import type { UserProfile } from '../types';
import { getProfile } from '../services/api';

interface ProfileContextType {
  profile: UserProfile | null;
  profileId: number | null;
  setProfileId: (id: number) => void;
  refreshProfile: () => void;
  loading: boolean;
}

const ProfileContext = createContext<ProfileContextType>({
  profile: null,
  profileId: null,
  setProfileId: () => {},
  refreshProfile: () => {},
  loading: false,
});

export function ProfileProvider({ children }: { children: ReactNode }) {
  const [profileId, setProfileIdState] = useState<number | null>(() => {
    const stored = localStorage.getItem('pathfinder_profile_id');
    return stored ? parseInt(stored) : null;
  });
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(false);

  const setProfileId = (id: number) => {
    localStorage.setItem('pathfinder_profile_id', String(id));
    setProfileIdState(id);
  };

  const refreshProfile = async () => {
    if (!profileId) return;
    try {
      const p = await getProfile(profileId);
      setProfile(p);
    } catch (err) {
      console.error('Failed to refresh profile', err);
    }
  };

  useEffect(() => {
    if (!profileId) {
      setProfile(null);
      return;
    }
    setLoading(true);
    getProfile(profileId)
      .then(setProfile)
      .catch(() => {
        localStorage.removeItem('pathfinder_profile_id');
        setProfileIdState(null);
      })
      .finally(() => setLoading(false));
  }, [profileId]);

  return (
    <ProfileContext.Provider value={{ profile, profileId, setProfileId, refreshProfile, loading }}>
      {children}
    </ProfileContext.Provider>
  );
}

export const useProfile = () => useContext(ProfileContext);
