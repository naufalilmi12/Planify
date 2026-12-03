import type { Timestamp } from 'firebase/firestore';

export type OrganizationRecordStatus = 'active' | 'archived';

export interface Note {
  id: string;
  userId: string;
  title: string;
  content: string;
  category: string;
  collectionId: string;
  pinned: boolean;
  status: OrganizationRecordStatus;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface NoteFormValues {
  title: string;
  content: string;
  category: string;
  collectionId: string;
  pinned: boolean;
}

export interface PersonalCollection {
  id: string;
  userId: string;
  name: string;
  description: string;
  status: OrganizationRecordStatus;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface CollectionFormValues {
  name: string;
  description: string;
}

export interface Checklist {
  id: string;
  userId: string;
  title: string;
  description: string;
  status: OrganizationRecordStatus;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface ChecklistFormValues {
  title: string;
  description: string;
}

export interface ChecklistItem {
  id: string;
  userId: string;
  checklistId: string;
  title: string;
  completed: boolean;
  order: number;
  completedAt: Timestamp | null;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface ChecklistItemFormValues {
  title: string;
}
