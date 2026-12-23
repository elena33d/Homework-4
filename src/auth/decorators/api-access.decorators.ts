import { applyDecorators } from '@nestjs/common';
import { ApiBearerAuth, ApiForbiddenResponse, ApiUnauthorizedResponse } from '@nestjs/swagger';
import { Role } from '../../users/entities/user.entity.js';
import { Roles } from './roles.decorator.js';

/** Будь-який авторизований користувач */
export const Authenticated = () =>
  applyDecorators(ApiBearerAuth(), ApiUnauthorizedResponse({ description: 'Missing, invalid or expired access token' }));

/** Тільки адміністратор */
export const AdminOnly = () =>
  applyDecorators(Roles(Role.Admin), Authenticated(), ApiForbiddenResponse({ description: 'Admin role required' }));
