/**
 * Cấu hình kiểm tra chất lượng mã và các quy tắc phù hợp với môi trường của ứng dụng.
 */

import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: ['dist/**', 'node_modules/**'],
  },
  ...tseslint.configs.recommended,
);