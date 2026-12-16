/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Register from '../Register';
import Profile from '../Profile';
import { departmentService } from '../../services/departments/department.service';
import { APP_CONFIG } from '../../config/app.config';
import { UserProfile } from '../../types';

describe('Member Identity Handover Contract (Register & Profile UI)', () => {
  const originalUseMock = APP_CONFIG.features.useMockServices;

  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    APP_CONFIG.features.useMockServices = false;
    vi.spyOn(departmentService, 'getDepartments').mockResolvedValue([
      { id: 'computer-science', name: 'Computer Science', school: 'Computing' },
    ]);
  });

  afterEach(() => {
    APP_CONFIG.features.useMockServices = originalUseMock;
  });

  it('Register submits collapsed single `name` without separate firstName/lastName fields and enforces 255-char max', async () => {
    const onLoginSuccess = vi.fn();
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      status: 201,
      json: async () => ({
        success: true,
        data: {
          id: 'usr-id-1',
          email: 'ada@futa.edu.ng',
          name: 'Ada Grace Okafor',
          firstName: 'Ada',
          lastName: 'Grace Okafor',
          gender: 'Female',
          departmentId: 'computer-science',
          academicLevel: '200 Level',
          roles: ['Member'],
        },
      }),
    } as Response);

    render(
      <MemoryRouter>
        <Register onLoginSuccess={onLoginSuccess} />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect((document.getElementById('register-dept-input') as HTMLSelectElement).disabled).toBe(false);
    });

    // Reject over 255 chars
    fireEvent.change(document.getElementById('register-name-input')!, {
      target: { value: 'A'.repeat(256) },
    });
    fireEvent.change(document.getElementById('register-email-input')!, {
      target: { value: 'ada@futa.edu.ng' },
    });
    fireEvent.change(document.getElementById('register-gender-input')!, {
      target: { value: 'Female' },
    });
    fireEvent.change(document.getElementById('register-password-input')!, {
      target: { value: 'StrongPass123' },
    });
    fireEvent.change(document.getElementById('register-dept-input')!, {
      target: { value: 'computer-science' },
    });

    fireEvent.submit(document.getElementById('register-form')!);
    expect(await screen.findByRole('alert')).toHaveTextContent(
      /255 characters or fewer/i
    );
    expect(fetchSpy).not.toHaveBeenCalled();

    // Valid name with leading/trailing and repeated internal whitespace
    fireEvent.change(document.getElementById('register-name-input')!, {
      target: { value: '  Ada   Grace  Okafor  ' },
    });
    fireEvent.submit(document.getElementById('register-form')!);

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledTimes(1);
    });

    const sentBody = JSON.parse(String(fetchSpy.mock.calls[0][1]?.body));
    expect(sentBody.name).toBe('Ada Grace Okafor');
    expect('firstName' in sentBody).toBe(false);
    expect('lastName' in sentBody).toBe(false);
    expect(onLoginSuccess).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Ada Grace Okafor',
        firstName: 'Ada',
        lastName: 'Grace Okafor',
        gender: 'Female',
      })
    );
  });

  it('Profile edits and submits full `name` via PUT /api/users/profile, displays gender-aware greeting preview, and omits gender/name-parts', async () => {
    const initialUser: UserProfile = {
      id: 'usr-prof-1',
      name: 'Temiloluwa Afolabi',
      firstName: 'Temiloluwa',
      lastName: 'Afolabi',
      gender: 'Female',
      email: 'ada@futa.edu.ng',
      departmentId: 'computer-science',
      department: 'Computer Science',
      academicLevel: '300 Level',
      level: '300 Level',
      subgroup: 'Academic',
      roles: ['Member'],
      role: 'Member',
    };
    localStorage.setItem(APP_CONFIG.storageKeys.userSession, JSON.stringify(initialUser));

    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        success: true,
        data: {
          name: 'Ada Grace Okafor',
          firstName: 'Ada',
          lastName: 'Grace Okafor',
        },
      }),
    } as Response);

    const onUpdateProfile = vi.fn();

    render(
      <MemoryRouter>
        <Profile currentUser={initialUser} onUpdateProfile={onUpdateProfile} />
      </MemoryRouter>
    );

    expect(document.getElementById('profile-preferred-name')).toBeNull();
    expect(document.getElementById('profile-greeting-preview')).toHaveTextContent('Sis. Temiloluwa');
    expect(document.getElementById('profile-gender-info')).toHaveTextContent('Female');

    fireEvent.change(document.getElementById('profile-name')!, {
      target: { value: '  Ada   Grace  Okafor  ' },
    });
    expect(document.getElementById('profile-greeting-preview')).toHaveTextContent('Sis. Ada');

    fireEvent.submit(document.getElementById('profile-form')!);

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledTimes(1);
    });

    const [url, init] = fetchSpy.mock.calls[0];
    expect(String(url)).toContain('/users/profile');
    expect(init?.method).toBe('PUT');
    const sentBody = JSON.parse(String(init?.body));
    expect(sentBody.name).toBe('Ada Grace Okafor');
    expect('firstName' in sentBody).toBe(false);
    expect('lastName' in sentBody).toBe(false);
    expect('gender' in sentBody).toBe(false);

    await waitFor(() => {
      expect(onUpdateProfile).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Ada Grace Okafor',
          firstName: 'Ada',
          lastName: 'Grace Okafor',
          gender: 'Female',
        })
      );
    });
  });

  it('Profile renders greeting preview without title when user gender is missing', () => {
    const unknownGenderUser: UserProfile = {
      id: 'usr-prof-2',
      name: 'Ada',
      gender: null,
      email: 'ada@futa.edu.ng',
      department: 'Computer Science',
      academicLevel: '100 Level',
      roles: ['Member'],
      role: 'Member',
    };

    render(
      <MemoryRouter>
        <Profile currentUser={unknownGenderUser} onUpdateProfile={vi.fn()} />
      </MemoryRouter>
    );

    expect(document.getElementById('profile-greeting-preview')).toHaveTextContent(/^Ada$/);
    expect(document.getElementById('profile-gender-info')).toHaveTextContent('Not specified');
  });
});
