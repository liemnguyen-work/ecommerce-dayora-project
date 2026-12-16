/**
 * Kiểm tra cấu trúc và ràng buộc của bộ quy tắc trước khi lưu hoặc phát hành.
 */

export type RuleValidationError = {
  path: string;
  message: string;
};

const SCENARIOS = ['PICNIC', 'DATE', 'BEACH'] as const;

/**
 * Kiểm tra tình huống, công dụng, định mức và dữ liệu bắt buộc của từng quy tắc để loại bộ không
 * hợp lệ.
 */
export function validateRules(
  value: unknown,
): RuleValidationError[] {
  const errors: RuleValidationError[] = [];

  if (!Array.isArray(value)) {
    return [
      {
        path: 'rules',
        message: 'Phải là danh sách quy tắc',
      },
    ];
  }

  if (value.length === 0) {
    return [
      {
        path: 'rules',
        message: 'Danh sách quy tắc không được rỗng',
      },
    ];
  }

  const scenariosWithEssential = new Set<string>();

  value.forEach((item: unknown, index: number) => {
    const path = `rules[${index}]`;

    if (
      typeof item !== 'object' ||
      item === null ||
      Array.isArray(item)
    ) {
      errors.push({
        path,
        message: 'Quy tắc phải là một object',
      });
      return;
    }

    const rule = item as Record<string, unknown>;

    const validScenario =
      typeof rule.scenario === 'string' &&
      SCENARIOS.some(
        (scenario) => scenario === rule.scenario,
      );

    if (!validScenario) {
      errors.push({
        path: `${path}.scenario`,
        message: 'Scenario phải là PICNIC, DATE hoặc BEACH',
      });
    }

    if (
      typeof rule.useType !== 'string' ||
      rule.useType.trim().length === 0
    ) {
      errors.push({
        path: `${path}.useType`,
        message: 'useType phải là chuỗi không rỗng',
      });
    }

    if (typeof rule.essential !== 'boolean') {
      errors.push({
        path: `${path}.essential`,
        message: 'essential phải là boolean',
      });
    }

    if (
      rule.mode !== 'shared' &&
      rule.mode !== 'per_person'
    ) {
      errors.push({
        path: `${path}.mode`,
        message: 'mode phải là shared hoặc per_person',
      });
    }

    if (
      typeof rule.perPerson !== 'number' ||
      !Number.isFinite(rule.perPerson) ||
      rule.perPerson <= 0
    ) {
      errors.push({
        path: `${path}.perPerson`,
        message: 'perPerson phải là số dương lớn hơn 0',
      });
    }

    if (
      validScenario &&
      typeof rule.scenario === 'string' &&
      rule.essential === true
    ) {
      scenariosWithEssential.add(rule.scenario);
    }
  });

  for (const scenario of SCENARIOS) {
    if (!scenariosWithEssential.has(scenario)) {
      errors.push({
        path: 'rules',
        message: `${scenario} phải có ít nhất một món thiết yếu`,
      });
    }
  }

  return errors;
}
