export type Platform = "WEB" | "YOUTUBE" | "INSTAGRAM" | "TIKTOK" | "FACEBOOK" | "OTHER";
export type LinkStatus = "NEW" | "USING" | "USED";

// API response shapes
export interface ApiTag {
  id: string;
  userId: string;
  name: string;
  createdAt: string;
  updatedAt: string;
}

export interface ApiLink {
  id: string;
  userId: string;
  url: string;
  customName: string;
  note?: string | null;
  platform: Platform;
  status: LinkStatus;
  usedInProject?: string | null;
  createdAt: string;
  updatedAt: string;
  tags: ApiTag[];
}
