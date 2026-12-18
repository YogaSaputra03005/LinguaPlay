<?php

namespace App\Http\Controllers;

use App\Models\Classroom;
use App\Models\School;
use App\Models\Student;
use App\Models\Unit;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class AdminController extends Controller
{
    private function authorizeAdmin(Request $request): ?JsonResponse
    {
        $user = $request->user();
        if (! $user || $user->role !== 'admin') {
            return response()->json(['message' => 'Akses khusus Admin Platform.'], 403);
        }

        return null;
    }

    private function generateTempPassword(): string
    {
        $alphabet = 'abcdefghjkmnpqrstuvwxyz23456789';
        $password = '';
        for ($i = 0; $i < 10; $i++) {
            $password .= $alphabet[random_int(0, strlen($alphabet) - 1)];
        }

        return $password;
    }

    /**
     * @return array<string, mixed>
     */
    private function formatSchool(School $school): array
    {
        $teacherIds = User::where('role', 'teacher')
            ->where('school_id', $school->id)
            ->pluck('id');

        $classroomIds = Classroom::whereIn('teacher_id', $teacherIds)->pluck('id');
        $account = User::where('role', 'school')->where('school_id', $school->id)->first();

        return [
            'id' => $school->id,
            'name' => $school->name,
            'subscription_status' => $school->subscription_status,
            'subscription_until' => $school->subscription_until?->format('Y-m-d'),
            'is_active' => $school->hasActiveSubscription(),
            'created_at' => $school->created_at?->format('Y-m-d'),
            'account_name' => $account?->name,
            'account_email' => $account?->email,
            'teachers_count' => $teacherIds->count(),
            'classrooms_count' => $classroomIds->count(),
            'students_count' => Student::whereIn('classroom_id', $classroomIds)->count(),
        ];
    }

    public function schoolsIndex(Request $request): JsonResponse
    {
        if ($denied = $this->authorizeAdmin($request)) {
            return $denied;
        }

        $schools = School::orderBy('name')
            ->get()
            ->map(fn (School $school) => $this->formatSchool($school));

        return response()->json($schools);
    }

    public function schoolsStore(Request $request): JsonResponse
    {
        if ($denied = $this->authorizeAdmin($request)) {
            return $denied;
        }

        $data = $request->validate([
            'school_name' => ['required', 'string', 'max:120'],
            'operator_name' => ['required', 'string', 'max:80'],
            'email' => ['required', 'email', 'max:120', 'unique:users,email'],
            'password' => ['required', 'string', 'min:8', 'max:72'],
        ]);

        $school = DB::transaction(function () use ($data) {
            $createdSchool = School::create([
                'name' => trim($data['school_name']),
                'subscription_status' => 'inactive',
                'subscription_until' => null,
            ]);

            User::create([
                'name' => trim($data['operator_name']),
                'email' => strtolower(trim($data['email'])),
                'password' => Hash::make($data['password']),
                'role' => 'school',
                'school_id' => $createdSchool->id,
            ]);

            return $createdSchool;
        });

        return response()->json($this->formatSchool($school), 201);
    }

    public function schoolsUpdate(Request $request, int $id): JsonResponse
    {
        if ($denied = $this->authorizeAdmin($request)) {
            return $denied;
        }

        $school = School::find($id);
        if (! $school) {
            return response()->json(['message' => 'Sekolah tidak ditemukan.'], 404);
        }

        $data = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:120'],
            'subscription_status' => ['required', 'string', 'in:inactive,active,expired'],
            'subscription_until' => ['nullable', 'date'],
        ]);

        $school->update([
            'name' => isset($data['name']) ? trim($data['name']) : $school->name,
            'subscription_status' => $data['subscription_status'],
            'subscription_until' => $data['subscription_until'] ?? null,
        ]);

        return response()->json($this->formatSchool($school->fresh()));
    }

    public function schoolsResetPassword(Request $request, int $id): JsonResponse
    {
        if ($denied = $this->authorizeAdmin($request)) {
            return $denied;
        }

        $account = User::where('role', 'school')->where('school_id', $id)->first();
        if (! $account) {
            return response()->json(['message' => 'Akun operator sekolah tidak ditemukan.'], 404);
        }

        $tempPassword = $this->generateTempPassword();
        $account->update([
            'password' => Hash::make($tempPassword),
        ]);

        return response()->json([
            'name' => $account->name,
            'email' => $account->email,
            'temporary_password' => $tempPassword,
        ]);
    }

    public function schoolsDestroy(Request $request, int $id): JsonResponse
    {
        if ($denied = $this->authorizeAdmin($request)) {
            return $denied;
        }

        $school = School::find($id);
        if (! $school) {
            return response()->json(['message' => 'Sekolah tidak ditemukan.'], 404);
        }

        if ($school->subscription_status !== 'inactive') {
            return response()->json([
                'message' => 'Hanya sekolah yang belum pernah diaktifkan yang dapat dihapus.',
            ], 422);
        }

        DB::transaction(function () use ($school) {
            $teacherIds = User::where('role', 'teacher')->where('school_id', $school->id)->pluck('id');
            Unit::whereIn('owner_id', $teacherIds)->delete();
            Classroom::whereIn('teacher_id', $teacherIds)->delete();
            User::where('school_id', $school->id)->delete();
            $school->delete();
        });

        return response()->json(['message' => 'Sekolah berhasil dihapus.']);
    }
}
