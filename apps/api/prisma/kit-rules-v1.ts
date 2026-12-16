/**
 * Dữ liệu quy tắc Kit Builder phiên bản đầu và bước kiểm tra trước khi sử dụng.
 */

type Scenario = 'PICNIC' | 'DATE' | 'BEACH';

type KitRule = {
  scenario: Scenario;
  useType: string;
  essential: boolean;
  mode: 'shared' | 'per_person';
  perPerson: number;
  unit: string;
};

const scenarios: Scenario[] = ['PICNIC', 'DATE', 'BEACH'];

// Công việc #153: bộ quy tắc RuleSet phiên bản 1.
// Định mức demo theo tài liệu KIT-RULES-PROPOSAL.
// TC mặc định không được tự thêm vào bộ kit.

const ruleTemplates = [
  {
    useType: 'seating',
    mode: 'shared',
    perPerson: 1,
    unit: 'người được đáp ứng',
  },
  {
    useType: 'drink_personal',
    mode: 'per_person',
    perPerson: 1,
    unit: 'bình',
  },
  {
    useType: 'food_container',
    mode: 'per_person',
    perPerson: 1,
    unit: 'hộp',
  },
  {
    useType: 'utensils',
    mode: 'per_person',
    perPerson: 1,
    unit: 'bộ',
  },
  {
    useType: 'drink_cup',
    mode: 'per_person',
    perPerson: 1,
    unit: 'ly',
  },
  {
    useType: 'tissue',
    mode: 'per_person',
    perPerson: 5,
    unit: 'tờ',
  },
  {
    useType: 'trash_bag',
    mode: 'per_person',
    perPerson: 1,
    unit: 'túi rời',
  },
] as const;

// Phân loại thiết yếu theo tài liệu đã chọn
const essentialByScenario: Record<Scenario, string[]> = {
  PICNIC: [
    'seating',
    'drink_personal',
    'food_container',
    'tissue',
    'trash_bag',
  ],
  DATE: [
    'seating',
    'drink_personal',
    'tissue',
    'trash_bag',
  ],
  BEACH: [
    'seating',
    'drink_personal',
    'tissue',
    'trash_bag',
  ],
};

// Tạo 21 quy tắc: 3 tình huống x 7 công dụng
export const rules: KitRule[] = scenarios.flatMap((scenario) =>
  ruleTemplates.map((template) => ({
    ...template,
    scenario,
    essential: essentialByScenario[scenario].includes(
      template.useType
    ),

    // BEACH cần 10 tờ khăn giấy/người
    perPerson:
      scenario === 'BEACH' && template.useType === 'tissue'
        ? 10
        : template.perPerson,
  }))
);

/**
 * Kiểm tra định mức, công dụng và tình huống của bộ quy tắc khởi tạo.
 */
export function validateRules(rulesToValidate: KitRule[]): void {
  if (rulesToValidate.length !== 21) {
    throw new Error('RuleSet v1 must contain exactly 21 rules');
  }

  for (const scenario of scenarios) {
    const scenarioRules = rulesToValidate.filter(
      (rule) => rule.scenario === scenario
    );

    if (scenarioRules.length !== 7) {
      throw new Error(
        `${scenario} must contain exactly 7 rules`
      );
    }

    const useTypes = scenarioRules.map(
      (rule) => rule.useType
    );

    if (new Set(useTypes).size !== 7) {
      throw new Error(
        `Duplicate useType in scenario ${scenario}`
      );
    }

    for (const rule of scenarioRules) {
      if (
        !Number.isFinite(rule.perPerson) ||
        rule.perPerson <= 0 ||
        !rule.unit.trim()
      ) {
        throw new Error(
          `Invalid rule: ${scenario}/${rule.useType}`
        );
      }
    }
  }

  console.log('RuleSet validated: 21 rules');
}
