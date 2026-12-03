import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  User,
  signInWithPopup,
  GoogleAuthProvider,
  signOut as firebaseSignOut,
  onAuthStateChanged,
} from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc, onSnapshot } from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { UserProfile, UserRole } from '../types';

interface AuthContextType {
  currentUser: User | null;
  userProfile: UserProfile | null;
  loading: boolean;
  needsRoleSetup: boolean;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  saveUserProfile: (role: UserRole, details: { roomNumber?: string; department?: string; phone?: string }) => Promise<void>;
  switchRoleForDemo: (role: UserRole) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const ADMIN_EMAIL = 'akshayjais2007@gmail.com';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [needsRoleSetup, setNeedsRoleSetup] = useState<boolean>(false);

  useEffect(() => {
    let unsubscribeProfile: (() => void) | null = null;

    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      // Unsubscribe any previous profile listener
      if (unsubscribeProfile) {
        unsubscribeProfile();
        unsubscribeProfile = null;
      }

      setCurrentUser(user);

      if (user) {
        // Listen to user profile document
        const userRef = doc(db, 'users', user.uid);
        unsubscribeProfile = onSnapshot(
          userRef,
          (docSnap) => {
            if (docSnap.exists()) {
              const data = docSnap.data() as UserProfile;
              setUserProfile(data);
              setNeedsRoleSetup(false);
            } else {
              // User has signed in with Google for the first time, prompt role setup
              setUserProfile(null);
              setNeedsRoleSetup(true);
            }
            setLoading(false);
          },
          (error) => {
            console.warn('User profile subscription notice:', error?.message || error);
            // Fallback profile gracefully if rules are propagating or profile not yet created
            if (user) {
              const fallbackRole: UserRole = user.email === ADMIN_EMAIL ? 'admin' : 'student';
              setUserProfile({
                uid: user.uid,
                email: user.email || '',
                displayName: user.displayName || 'Resident',
                photoURL: user.photoURL || undefined,
                role: fallbackRole,
                roomNumber: '',
                createdAt: new Date().toISOString(),
              });
            }
            setLoading(false);
          }
        );
      } else {
        setUserProfile(null);
        setNeedsRoleSetup(false);
        setLoading(false);
      }
    });

    return () => {
      if (unsubscribeProfile) {
        unsubscribeProfile();
      }
      unsubscribeAuth();
    };
  }, []);

  const signInWithGoogle = async () => {
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      await signInWithPopup(auth, provider);
    } catch (error: any) {
      if (
        error?.code === 'auth/popup-closed-by-user' ||
        error?.code === 'auth/cancelled-popup-request'
      ) {
        // User closed or dismissed the popup window before finishing sign-in
        return;
      }
      console.warn('Google Sign-in popup issue:', error?.message || error);
      throw error;
    }
  };

  const signOut = async () => {
    try {
      await firebaseSignOut(auth);
      setUserProfile(null);
    } catch (error: any) {
      console.warn('Sign out warning:', error?.message || error);
    }
  };

  const saveUserProfile = async (
    role: UserRole,
    details: { roomNumber?: string; department?: string; phone?: string }
  ) => {
    if (!currentUser) return;
    const now = new Date().toISOString();

    const profileData: UserProfile = {
      uid: currentUser.uid,
      email: currentUser.email || '',
      displayName: currentUser.displayName || 'Hostel Resident',
      photoURL: currentUser.photoURL || undefined,
      role,
      roomNumber: details.roomNumber?.trim() || '',
      department: details.department?.trim() || '',
      phone: details.phone?.trim() || '',
      createdAt: now,
      updatedAt: now,
    };

    try {
      await setDoc(doc(db, 'users', currentUser.uid), profileData);
      setUserProfile(profileData);
      setNeedsRoleSetup(false);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${currentUser.uid}`);
    }
  };

  const switchRoleForDemo = async (newRole: UserRole) => {
    if (!currentUser || !userProfile) return;
    try {
      const updated = {
        ...userProfile,
        role: newRole,
        updatedAt: new Date().toISOString(),
      };
      await updateDoc(doc(db, 'users', currentUser.uid), {
        role: newRole,
        updatedAt: new Date().toISOString(),
      });
      setUserProfile(updated);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${currentUser.uid}`);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        userProfile,
        loading,
        needsRoleSetup,
        signInWithGoogle,
        signOut,
        saveUserProfile,
        switchRoleForDemo,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
