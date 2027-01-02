// First, so every schema built from here on gets the app's default messages.
import '#src/Libraries/ValidationMessages';

import * as Yup from 'yup';

import type {FezType} from '#src/Enums/FezType';
import {FezTypeHelpers} from '#src/Helpers/Enums/FezTypeHelpers';
import {isIOS} from '#src/Libraries/Platform/Detection';
import {isWellFormed} from '#src/Libraries/RegistrationCode';
import {completeServerUrl, isCleartextPermitted, parseServerUrl} from '#src/Libraries/ServerUrl';

export const UsernameValidation = Yup.string()
  .matches(/^[a-zA-Z0-9-.+_]+$/, 'Username can only contain alphanumeric characters plus "-.+_"')
  .min(2)
  .max(50)
  .required('Username cannot be empty.');

export const RecoveryKeyValidation = Yup.string()
  .min(6)
  .max(7)
  .required('Six-character registration code is required.');

/**
 * Validates a THO registration code: 6 alphanumeric characters with optional whitespace.
 */
export const RegistrationCodeValidation = Yup.string()
  .required('Registration code is required.')
  .test('well-formed', 'Registration code must be 6 letters or numbers. Spaces are optional.', value =>
    isWellFormed(value ?? ''),
  );

export const AccountRecoveryValidation = Yup.string()
  .min(6)
  .required('Old password, registration code, or recovery key required.');

export const PasswordValidation = Yup.string().min(6).max(50).required('Password cannot be empty.');

export const KeywordValidation = Yup.string()
  .matches(/^[a-z]+$/, 'Keyword must be a lowercase word.')
  .min(4)
  .required('A word is required');

// This is a blend of Title/Location/Info from LFGs.
export const InfoStringValidation = Yup.string().min(3).max(2000).required('Cannot be empty.');

export const IntegerValidation = Yup.string()
  .matches(/^[0-9]+$/, 'Must be an integer.')
  .required('Integer required');

// Only LFG types are valid here, so this uses the LFG subset rather than Object.values(FezType).
export const LFGTypeValidation = Yup.mixed<FezType>().oneOf(FezTypeHelpers.lfgTypes, 'Invalid LFG type selected');

export const DateValidation = Yup.date().required('Date is required');

export const EmailValidation = Yup.string().email().min(2).max(50);

export const RoomNumberValidation = Yup.string()
  .optional()
  .min(4, 'If specified, must be minimum 4 characters')
  .max(20);

export const OptionalURLValidation = Yup.string().url('Enter a full address, starting with https://').optional();

export const OptionalBioStringValidation = Yup.string().max(2000).optional();

export const ForumPostTextValidation = Yup.string()
  .required('Post is required.')
  .min(1, 'Post cannot be empty.')
  .max(2000, 'Post must be less than 2000 characters.')
  .test('maxLines', 'Post must be less than 25 lines', value => {
    return value.split(/\r\n|\r|\n/).length <= 25;
  });

/** A hand-typed server address. It is judged as `completeServerUrl` reads it, which is what must be saved. */
export const ServerURLValidation = Yup.string()
  .required('Server URL cannot be empty.')
  .test({
    name: 'serverAddress',
    message: 'Enter a server address, like beta.twitarr.com',
    test: value => !value || !!parseServerUrl(completeServerUrl(value)),
  })
  .test({
    name: 'cleartext',
    message: 'This server address must use https://',
    test: value => {
      const server = parseServerUrl(completeServerUrl(value ?? ''));
      return server?.scheme !== 'http' || isCleartextPermitted(server.host, {isIOS, isDev: __DEV__});
    },
  });

export const SSIDValidation = Yup.string().required('SSID is required.').min(2).max(32);

export const PuzzleAnswerValidation = Yup.string()
  .trim()
  .required('Enter an answer to submit.')
  .max(100, 'Answer must be 100 characters or fewer.');
