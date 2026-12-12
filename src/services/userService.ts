import { api } from './api';

export interface UpdateUserProfilePayload {
    fullName?: string;
    username?: string;
}

export interface ChangePasswordPayload {
    currentPassword: string;
    newPassword: string;
}

export interface UserProfileResponse {
    id: string;
    email: string;
    username?: string;
    fullName: string;
    avatarUrl?: string;
    isEmailVerified: boolean;
    status: string;
    roles: string[];
    createdAt: string;
    updatedAt: string;
}

export const userService = {
    /**
     * GET /users/me
     * Fetch the safe profile of the current logged-in user
     */
    getProfile: async (): Promise<UserProfileResponse> => {
        const response = await api.get<UserProfileResponse>('/users/me');
        return response.data;
    },

    /**
     * PATCH /users/me
     * Update display name, handle, or avatar
     */
    updateProfile: async (payload: UpdateUserProfilePayload): Promise<UserProfileResponse> => {
        const response = await api.patch<UserProfileResponse>('/users/me', payload);
        return response.data;
    },

    /**
     * POST /users/me/avatar (multipart). The backend validates the image and stores it in R2;
     * the returned profile carries the stable CDN avatarUrl.
     */
    uploadAvatar: async (file: File): Promise<UserProfileResponse> => {
        const form = new FormData();
        form.append('file', file);
        const response = await api.post<UserProfileResponse>('/users/me/avatar', form);
        return response.data;
    },

    /** DELETE /users/me/avatar */
    removeAvatar: async (): Promise<UserProfileResponse> => {
        const response = await api.delete<UserProfileResponse>('/users/me/avatar');
        return response.data;
    },

    /**
     * PATCH /users/me/password
     * Change password and revoke all active refresh sessions
     */
    changePassword: async (payload: ChangePasswordPayload): Promise<{ message: string }> => {
        const response = await api.patch<{ message: string }>('/users/me/password', payload);
        return response.data;
    },
};
