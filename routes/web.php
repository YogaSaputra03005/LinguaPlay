<?php

use App\Http\Controllers\AdminController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\ParentController;
use App\Http\Controllers\PublicGameController;
use App\Http\Controllers\SchoolController;
use App\Http\Controllers\TeacherController;
use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return view('welcome');
});

Route::prefix('api')->group(function () {
    Route::get('/me', [AuthController::class, 'me']);
    Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:15,1');

    Route::get('/template/bank', [PublicGameController::class, 'templateBank']);
    Route::get('/classrooms/{code}', [PublicGameController::class, 'checkClassroom'])->middleware('throttle:30,1');
    Route::post('/sessions', [PublicGameController::class, 'storeSession'])->middleware('throttle:40,1');

    Route::middleware('auth')->group(function () {
        Route::post('/logout', [AuthController::class, 'logout']);
        Route::post('/account/profile', [AuthController::class, 'updateProfile']);
        Route::post('/account/password', [AuthController::class, 'updatePassword']);

        Route::get('/admin/schools', [AdminController::class, 'schoolsIndex']);
        Route::post('/admin/schools', [AdminController::class, 'schoolsStore']);
        Route::put('/admin/schools/{id}', [AdminController::class, 'schoolsUpdate']);
        Route::post('/admin/schools/{id}/reset-password', [AdminController::class, 'schoolsResetPassword']);
        Route::delete('/admin/schools/{id}', [AdminController::class, 'schoolsDestroy']);

        Route::get('/school/overview', [SchoolController::class, 'overview']);
        Route::post('/school/teachers', [SchoolController::class, 'teachersStore']);
        Route::post('/school/teachers/{id}/reset-password', [SchoolController::class, 'teachersResetPassword']);
        Route::delete('/school/teachers/{id}', [SchoolController::class, 'teachersDestroy']);

        Route::get('/teacher/dashboard', [TeacherController::class, 'dashboard']);
        Route::post('/teacher/classrooms', [TeacherController::class, 'classroomsStore']);
        Route::put('/teacher/classrooms/{id}', [TeacherController::class, 'classroomsUpdate']);
        Route::post('/teacher/classrooms/{id}/regenerate-code', [TeacherController::class, 'classroomsRegenerateCode']);
        Route::delete('/teacher/classrooms/{id}', [TeacherController::class, 'classroomsDestroy']);

        Route::post('/teacher/units/copy-template', [TeacherController::class, 'copyTemplate']);
        Route::post('/teacher/units', [TeacherController::class, 'unitsStore']);
        Route::put('/teacher/units/{id}', [TeacherController::class, 'unitsUpdate']);
        Route::delete('/teacher/units/{id}', [TeacherController::class, 'unitsDestroy']);

        Route::post('/teacher/units/{unitId}/questions', [TeacherController::class, 'questionsStore']);
        Route::delete('/teacher/questions/{id}', [TeacherController::class, 'questionsDestroy']);

        Route::get('/teacher/classrooms/{classroomId}/students', [TeacherController::class, 'studentsIndex']);
        Route::post('/teacher/classrooms/{classroomId}/students', [TeacherController::class, 'studentsStore']);
        Route::delete('/teacher/students/{id}', [TeacherController::class, 'studentsDestroy']);

        Route::post('/teacher/students/{studentId}/parent', [TeacherController::class, 'parentStore']);
        Route::post('/teacher/classrooms/{classroomId}/parents-bulk', [TeacherController::class, 'parentsBulk']);
        Route::post('/teacher/students/{studentId}/parent/reset-password', [TeacherController::class, 'parentResetPassword']);
        Route::delete('/teacher/students/{studentId}/parent', [TeacherController::class, 'parentDestroy']);

        Route::delete('/teacher/sessions/{id}', [TeacherController::class, 'sessionsDestroy']);

        Route::get('/parent/summary', [ParentController::class, 'summary']);
    });
});
