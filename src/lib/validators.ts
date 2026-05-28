export type Validator<T = unknown> = (value: T) => string | null;

export const required =
  (label = 'Field'): Validator =>
  (value) => {
    if (value === null || value === undefined || value === '') {
      return `${label} is required`;
    }
    return null;
  };

export const minLen =
  (min: number, label = 'Field'): Validator<string> =>
  (value) => {
    if (!value) return `${label} is required`;
    if (value.length < min) {
      return `${label} must be at least ${min} characters`;
    }
    return null;
  };

export const isNumber =
  (label = 'Field'): Validator =>
  (value) => {
    if (value === null || value === undefined || value === '') return null;
    if (Number.isNaN(Number(value))) {
      return `${label} must be a number`;
    }
    return null;
  };

export const isIsoDate =
  (label = 'Field'): Validator<string> =>
  (value) => {
    if (!value) return null;
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return `${label} must be a valid ISO datetime`;
    }
    return null;
  };
