<?php

namespace App\Http\Controllers;

use App\Models\School;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;

class AuthController extends Controller
{
    /**
     * Format user and school payload for the SPA.
     *
     * @return array{authenticated: bool, user: array<string, mixed>|null, school: array<string, mixed>|null, csrf_token: string}
     */
    private function formatAuthPayload(?User $user): array
    {
        if (! $user) {
            return [
                'authenticated' => false,
                'user' => null,
                'school' => null,
                'csrf_token' => csrf_token(),
            ];
        }

        $school = $user->school_id ? School::find($user->school_id) : null;

        return [
            'authenticated' => true,
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
                'school_id' => $user->school_id,
                'student_id' => $user->student_id,
            ],
            'school' => $school ? [
                'id' => $school->id,
                'name' => $school->name,
                'subscription_status' => $school->subscription_status,
                'subscription_until' => $school->subscription_until?->format('Y-m-d'),
                'is_active' => $school->hasActiveSubscription(),
            ] : null,
            'csrf_token' => csrf_token(),
        ];
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json($this->formatAuthPayload($request->user()));
    }

    public function login(Request $request): JsonResponse
    {
        $credentials = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        if (! Auth::attempt($credentials, true)) {
            return response()->json([
                'message' => 'Email atau kata sandi salah.',
            ], 401);
        }

        $request->session()->regenerate();

        /** @var User $user */
        $user = Auth::user();

        return response()->json($this->formatAuthPayload($user));
    }

    public function logout(Request $request): JsonResponse
    {
        Auth::guard('web')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->json([
            'message' => 'Berhasil keluar dari akun.',
            'csrf_token' => csrf_token(),
        ]);
    }

    public function updateProfile(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        $data = $request->validate([
            'name' => ['required', 'string', 'max:100'],
        ]);

        $user->update([
            'name' => trim($data['name']),
        ]);

        return response()->json([
            'message' => 'Nama profil berhasil diperbarui.',
        ] + $this->formatAuthPayload($user->fresh()));
    }

    public function updatePassword(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        $data = $request->validate([
            'current_password' => ['required', 'string'],
            'new_password' => ['required', 'string', 'min:8', 'max:72', 'confirmed'],
        ]);

        if (! Hash::check($data['current_password'], $user->password)) {
            return response()->json([
                'message' => 'Kata sandi lama tidak sesuai.',
            ], 422);
        }

        if (Hash::check($data['new_password'], $user->password)) {
            return response()->json([
                'message' => 'Kata sandi baru harus berbeda dari kata sandi lama.',
            ], 422);
        }

        $user->update([
            'password' => Hash::make($data['new_password']),
        ]);

        return response()->json([
            'message' => 'Kata sandi berhasil diperbarui.',
        ]);
    }
}
