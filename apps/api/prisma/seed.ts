import { rules, validateRules } from './kit-rules-v1.js';

import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { hashPassword } from '../src/auth/password.js';
const prisma = new PrismaClient({
  adapter: new PrismaPg({
    connectionString: process.env.DATABASE_URL,
  }),
});

// Task #150: 6 Category
const categories = [
  ['TM', 'Thảm picnic'],
  ['BL', 'Bình nước và ly'],
  ['HD', 'Hộp đựng thực phẩm'],
  ['GN', 'Túi giữ nhiệt'],
  ['VS', 'Vật dụng vệ sinh'],
  ['PK', 'Phụ kiện tiện ích'],
] as const;

// Task #150: 3 ShippingRate
const shippingRates = [
  {
    zone: 'HCM_INNER',
    label: 'TP.HCM nội thành',
    fee: 20000,
    freeFromValue: 500000,
  },
  {
    zone: 'HCM_OUTER',
    label: 'TP.HCM ngoại thành',
    fee: 30000,
    freeFromValue: 500000,
  },
  {
    zone: 'OTHER',
    label: 'Tỉnh/thành khác',
    fee: 40000,
    freeFromValue: null,
  },
];

// Task #151: Kiểu dữ liệu một SKU
type Item = {
  code: string;
  name: string;
  productName?: string;
  material: string;
  color: string;
  price: number;
  unit: string;
  unitQty?: number;
  lengthCm?: number;
  widthCm?: number;
  heightCm?: number;
  volumeMl?: number;
  capacityPeople?: number;
  useType: string;
};

// Các useType cần đối chiếu với quy tắc Kit Builder.
// TM-005 sử dụng quy ước biến thể tại mục 3.1.
// Giá TM-005 tạm dùng giá TM-002 theo phương án đã chọn.

const items: Item[] = [
  // TM - Thảm picnic
  {
    code: 'TM-001',
    name: 'Thảm picnic gấp gọn 2 người',
    material: 'Vải polyester, lớp đế PE',
    color: 'Kem – teal',
    price: 149000,
    unit: 'Tấm',
    lengthCm: 140,
    widthCm: 150,
    capacityPeople: 2,
    useType: 'seating',
  },
  {
    code: 'TM-002',
    name: 'Thảm picnic gấp gọn 4 người',
    material: 'Vải polyester, lớp đế PE',
    color: 'Caro kem – olive',
    price: 229000,
    unit: 'Tấm',
    lengthCm: 200,
    widthCm: 200,
    capacityPeople: 4,
    useType: 'seating',
  },
  {
    code: 'TM-003',
    name: 'Thảm picnic gia đình 6 người',
    material: 'Vải polyester, lớp đế PE',
    color: 'Caro kem – đỏ đất',
    price: 319000,
    unit: 'Tấm',
    lengthCm: 240,
    widthCm: 240,
    capacityPeople: 6,
    useType: 'seating',
  },
  {
    code: 'TM-004',
    name: 'Thảm picnic cá nhân',
    material: 'Vải polyester, lớp đế PE',
    color: 'Olive',
    price: 89000,
    unit: 'Tấm',
    lengthCm: 90,
    widthCm: 140,
    capacityPeople: 1,
    useType: 'seating',
  },
  {
    code: 'TM-005',
    name: 'Thảm picnic gấp gọn 4 người',
    productName: 'Thảm picnic gấp gọn 4 người',
    material: 'Vải polyester, lớp đế PE',
    color: 'Caro be - xanh',
    price: 229000,
    unit: 'Tấm',
    lengthCm: 200,
    widthCm: 200,
    capacityPeople: 4,
    useType: 'seating',
  },

  // BL - Bình nước và ly
  {
    code: 'BL-001',
    name: 'Bình nước cá nhân 750 ml',
    material: 'Thân inox, nắp PP',
    color: 'Teal',
    price: 159000,
    unit: 'Bình',
    volumeMl: 750,
    heightCm: 25,
    useType: 'drink_personal',
  },
  {
    code: 'BL-002',
    name: 'Ly picnic có nắp 350 ml',
    material: 'Thân inox, nắp PP',
    color: 'Kem',
    price: 79000,
    unit: 'Ly',
    volumeMl: 350,
    heightCm: 11,
    useType: 'drink_cup',
  },
  {
    code: 'BL-003',
    name: 'Bình nước cá nhân 500 ml',
    material: 'Thân inox, nắp PP',
    color: 'Đỏ đất',
    price: 129000,
    unit: 'Bình',
    volumeMl: 500,
    heightCm: 22,
    useType: 'drink_personal',
  },
  {
    code: 'BL-004',
    name: 'Bình nước quai xách 1.000 ml',
    material: 'Thân inox, nắp PP',
    color: 'Olive',
    price: 199000,
    unit: 'Bình',
    volumeMl: 1000,
    heightCm: 28,
    useType: 'drink_personal',
  },
  {
    code: 'BL-005',
    name: 'Ly picnic có nắp 350 ml màu teal',
    productName: 'Ly picnic có nắp 350 ml',
    material: 'Thân inox, nắp PP',
    color: 'Teal',
    price: 79000,
    unit: 'Ly',
    volumeMl: 350,
    heightCm: 11,
    useType: 'drink_cup',
  },

  // HD - Hộp đựng thực phẩm
  {
    code: 'HD-001',
    name: 'Hộp đựng thực phẩm 1.000 ml',
    material: 'Thân và nắp PP, gioăng silicone',
    color: 'Nắp kem – thân trong',
    price: 89000,
    unit: 'Hộp',
    volumeMl: 1000,
    lengthCm: 20,
    widthCm: 14,
    heightCm: 7,
    useType: 'food_container',
  },
  {
    code: 'HD-002',
    name: 'Hộp đựng thực phẩm 600 ml',
    material: 'Thân và nắp PP, gioăng silicone',
    color: 'Nắp teal – thân trong',
    price: 59000,
    unit: 'Hộp',
    volumeMl: 600,
    lengthCm: 16,
    widthCm: 11,
    heightCm: 6,
    useType: 'food_container',
  },
  {
    code: 'HD-003',
    name: 'Hộp đựng thực phẩm 1.500 ml',
    material: 'Thân và nắp PP, gioăng silicone',
    color: 'Nắp olive – thân trong',
    price: 119000,
    unit: 'Hộp',
    volumeMl: 1500,
    lengthCm: 22,
    widthCm: 16,
    heightCm: 8,
    useType: 'food_container',
  },
  {
    code: 'HD-004',
    name: 'Hộp đựng thực phẩm 2 ngăn 1.000 ml',
    material: 'PP',
    color: 'Kem',
    price: 99000,
    unit: 'Hộp',
    volumeMl: 1000,
    lengthCm: 21,
    widthCm: 15,
    heightCm: 7,
    useType: 'food_container',
  },
  {
    code: 'HD-005',
    name: 'Hộp đựng thực phẩm 1.000 ml nắp teal',
    productName: 'Hộp đựng thực phẩm 1.000 ml',
    material: 'Thân và nắp PP, gioăng silicone',
    color: 'Nắp teal – thân trong',
    price: 89000,
    unit: 'Hộp',
    volumeMl: 1000,
    lengthCm: 20,
    widthCm: 14,
    heightCm: 7,
    useType: 'food_container',
  },

  // GN - Túi giữ nhiệt
  {
    code: 'GN-001',
    name: 'Túi giữ nhiệt xách tay 15 lít',
    material: 'Vải polyester, đệm PE, lớp lót phủ nhôm',
    color: 'Teal',
    price: 249000,
    unit: 'Túi',
    volumeMl: 15000,
    lengthCm: 30,
    widthCm: 22,
    heightCm: 23,
    useType: 'cooler',
  },
  {
    code: 'GN-002',
    name: 'Túi giữ nhiệt nhỏ 8 lít',
    material: 'Vải polyester, đệm PE, lớp lót phủ nhôm',
    color: 'Kem',
    price: 169000,
    unit: 'Túi',
    volumeMl: 8000,
    lengthCm: 25,
    widthCm: 18,
    heightCm: 18,
    useType: 'cooler',
  },
  {
    code: 'GN-003',
    name: 'Túi giữ nhiệt nhóm 25 lít',
    material: 'Vải polyester, đệm PE, lớp lót phủ nhôm',
    color: 'Olive',
    price: 329000,
    unit: 'Túi',
    volumeMl: 25000,
    lengthCm: 36,
    widthCm: 26,
    heightCm: 27,
    useType: 'cooler',
  },
  {
    code: 'GN-004',
    name: 'Túi giữ nhiệt xách tay 15 lít màu kem',
    productName: 'Túi giữ nhiệt xách tay 15 lít',
    material: 'Vải polyester, đệm PE, lớp lót phủ nhôm',
    color: 'Kem',
    price: 249000,
    unit: 'Túi',
    volumeMl: 15000,
    lengthCm: 30,
    widthCm: 22,
    heightCm: 23,
    useType: 'cooler',
  },
  {
    code: 'GN-005',
    name: 'Túi giữ nhiệt đeo vai 12 lít',
    material: 'Vải polyester, đệm PE, lớp lót phủ nhôm',
    color: 'Đỏ đất',
    price: 219000,
    unit: 'Túi',
    volumeMl: 12000,
    lengthCm: 28,
    widthCm: 20,
    heightCm: 22,
    useType: 'cooler',
  },

  // VS - Vật dụng vệ sinh
  {
    code: 'VS-001',
    name: 'Túi thu gom rác 20 lít cuộn 20 túi',
    material: 'Nhựa PE',
    color: 'Xanh đậm',
    price: 29000,
    unit: 'Cuộn',
    unitQty: 20,
    volumeMl: 20000,
    lengthCm: 45,
    widthCm: 50,
    useType: 'trash_bag',
  },
  {
    code: 'VS-002',
    name: 'Khăn giấy khô gói 100 tờ',
    material: 'Giấy',
    color: 'Trắng – bao kem',
    price: 19000,
    unit: 'Gói',
    unitQty: 100,
    lengthCm: 18,
    widthCm: 20,
    useType: 'tissue',
  },
  {
    code: 'VS-003',
    name: 'Khăn lau vải dùng lại',
    material: 'Vải cotton',
    color: 'Kem',
    price: 39000,
    unit: 'Khăn',
    lengthCm: 30,
    widthCm: 30,
    useType: 'cleaning',
  },
  {
    code: 'VS-004',
    name: 'Túi thu gom rác 35 lít cuộn 15 túi',
    material: 'Nhựa PE',
    color: 'Đen',
    price: 39000,
    unit: 'Cuộn',
    unitQty: 15,
    volumeMl: 35000,
    lengthCm: 55,
    widthCm: 65,
    useType: 'trash_bag',
  },
  {
    code: 'VS-005',
    name: 'Túi đựng đồ đã dùng 5 lít',
    material: 'Vải polyester',
    color: 'Olive',
    price: 49000,
    unit: 'Túi',
    volumeMl: 5000,
    lengthCm: 22,
    widthCm: 12,
    heightCm: 20,
    useType: 'used_items',
  },

  // PK - Phụ kiện tiện ích
  {
    code: 'PK-001',
    name: 'Giỏ picnic có nắp 18 lít',
    material: 'Mây, vải cotton',
    color: 'Mây tự nhiên – lót kem',
    price: 289000,
    unit: 'Giỏ',
    volumeMl: 18000,
    lengthCm: 38,
    widthCm: 26,
    heightCm: 25,
    useType: 'carry',
  },
  {
    code: 'PK-002',
    name: 'Bộ muỗng nĩa đũa cá nhân',
    material: 'Inox, túi vải polyester',
    color: 'Inox bạc – túi teal',
    price: 59000,
    unit: 'Bộ',
    unitQty: 1,
    useType: 'utensils',
  },
  {
    code: 'PK-003',
    name: 'Túi tote đựng đồ picnic',
    material: 'Vải canvas cotton',
    color: 'Kem',
    price: 89000,
    unit: 'Túi',
    lengthCm: 38,
    widthCm: 12,
    heightCm: 40,
    useType: 'carry',
  },
  {
    code: 'PK-004',
    name: 'Kẹp cố định thảm bộ 4 chiếc',
    material: 'Nhựa PP',
    color: 'Teal',
    price: 39000,
    unit: 'Bộ',
    unitQty: 4,
    lengthCm: 12,
    widthCm: 3,
    useType: 'mat_accessory',
  },
  {
    code: 'PK-005',
    name: 'Dây đai cuộn thảm',
    material: 'Dây polyester, khóa nhựa PP',
    color: 'Olive',
    price: 29000,
    unit: 'Dây',
    widthCm: 2.5,
    useType: 'mat_accessory',
  },
];

type SeedScenario = 'PICNIC' | 'DATE' | 'BEACH';

const scenariosByProductName: Record<string, SeedScenario[]> = {
  // TM - Tham picnic (4 Product)
  'Thảm picnic gấp gọn 2 người': ['PICNIC', 'DATE', 'BEACH'],
  'Thảm picnic gấp gọn 4 người': ['PICNIC', 'BEACH'],
  'Thảm picnic gia đình 6 người': ['PICNIC', 'BEACH'],
  'Thảm picnic cá nhân': ['PICNIC', 'BEACH'],

  // BL - Binh va ly (4 Product)
  'Bình nước cá nhân 750 ml': ['PICNIC', 'BEACH', 'DATE'],
  'Ly picnic có nắp 350 ml': ['PICNIC', 'DATE'],
  'Bình nước cá nhân 500 ml': ['BEACH'],
  'Bình nước quai xách 1.000 ml': ['PICNIC', 'BEACH'],

  // HD - Hop dung thuc pham (4 Product)
  'Hộp đựng thực phẩm 1.000 ml': ['PICNIC', 'DATE'],
  'Hộp đựng thực phẩm 600 ml': ['PICNIC', 'DATE'],
  'Hộp đựng thực phẩm 1.500 ml': ['PICNIC', 'BEACH'],
  'Hộp đựng thực phẩm 2 ngăn 1.000 ml': ['PICNIC', 'DATE'],

  // GN - Tui giu nhiet (4 Product)
  'Túi giữ nhiệt xách tay 15 lít': ['PICNIC', 'BEACH'],
  'Túi giữ nhiệt nhỏ 8 lít': ['DATE', 'BEACH'],
  'Túi giữ nhiệt nhóm 25 lít': ['PICNIC', 'BEACH'],
  'Túi giữ nhiệt đeo vai 12 lít': ['PICNIC', 'BEACH'],

  // VS - Ve sinh (5 Product)
  'Túi thu gom rác 20 lít cuộn 20 túi': ['PICNIC', 'BEACH', 'DATE'],
  'Khăn giấy khô gói 100 tờ': ['PICNIC', 'DATE', 'BEACH'],
  'Khăn lau vải dùng lại': ['PICNIC', 'DATE'],
  'Túi thu gom rác 35 lít cuộn 15 túi': ['PICNIC', 'BEACH'],
  'Túi đựng đồ đã dùng 5 lít': ['BEACH'],

  // PK - Phu kien (5 Product)
  'Giỏ picnic có nắp 18 lít': ['PICNIC', 'DATE'],
  'Bộ muỗng nĩa đũa cá nhân': ['PICNIC', 'DATE'],
  'Túi tote đựng đồ picnic': ['PICNIC', 'DATE', 'BEACH'],
  'Kẹp cố định thảm bộ 4 chiếc': ['PICNIC', 'BEACH'],
  'Dây đai cuộn thảm': ['PICNIC', 'BEACH'],
};

const contentByProductName: Record<
  string,
  { description: string; guide: string }
> = {
  // TM - Thảm picnic
  'Thảm picnic gấp gọn 2 người': {
    description:
      'Thảm picnic kích thước 140 × 150 cm dành cho hai người, làm từ vải polyester và lớp đế PE, phù hợp cho các chuyến dã ngoại ngắn ngày.',
    guide:
      'Gấp gọn thảm khi mang theo và trải trên bề mặt bằng phẳng khi sử dụng. Sau khi dùng, phủi sạch bụi bẩn và lau nhẹ bằng khăn ẩm. Để thảm khô trước khi gấp và bảo quản.',
  },
  'Thảm picnic gấp gọn 4 người': {
    description:
      'Thảm picnic kích thước 200 × 200 cm, sử dụng vải polyester và lớp đế PE, phù hợp cho nhóm bốn người cùng ngồi nghỉ hoặc dùng bữa ngoài trời.',
    guide:
      'Gấp gọn thảm để thuận tiện mang theo. Trải thảm trên khu vực bằng phẳng và tránh vật sắc nhọn. Phủi sạch bụi, lau bằng khăn ẩm và để khô trước khi cất.',
  },
  'Thảm picnic gia đình 6 người': {
    description:
      'Thảm picnic kích thước 240 × 240 cm dành cho gia đình hoặc nhóm sáu người, tạo không gian ngồi nghỉ và sinh hoạt ngoài trời.',
    guide:
      'Gấp thảm gọn trước khi di chuyển. Chọn khu vực đủ rộng và bằng phẳng để trải thảm. Sau khi sử dụng, loại bỏ bụi bẩn, lau sạch và để khô trước khi bảo quản.',
  },
  'Thảm picnic cá nhân': {
    description:
      'Thảm picnic kích thước 90 × 140 cm dành cho một người, làm từ vải polyester và lớp đế PE, phù hợp khi đi dã ngoại cá nhân.',
    guide:
      'Gấp gọn thảm để mang theo trong túi đồ. Trải trên bề mặt bằng phẳng khi cần ngồi nghỉ. Phủi sạch bụi và lau nhẹ bằng khăn ẩm sau khi sử dụng.',
  },

  // BL - Bình nước và ly
  'Bình nước cá nhân 750 ml': {
    description:
      'Bình nước dung tích 750 ml, cao 25 cm, có thân inox và nắp PP, phù hợp mang nước uống cá nhân trong chuyến dã ngoại.',
    guide:
      'Rửa sạch bình trước khi sử dụng và đóng nắp khi mang theo. Đặt bình theo chiều đứng trong túi đồ. Rửa sạch thân và nắp sau mỗi lần dùng, sau đó để khô.',
  },
  'Ly picnic có nắp 350 ml': {
    description:
      'Ly picnic dung tích 350 ml, cao 11 cm, có thân inox và nắp PP, phù hợp phục vụ đồ uống cá nhân ngoài trời.',
    guide:
      'Mang ly trong túi đồ picnic và đặt trên bề mặt bằng phẳng khi sử dụng. Đậy nắp khi chưa uống. Rửa sạch ly và nắp sau khi dùng rồi để khô.',
  },
  'Bình nước cá nhân 500 ml': {
    description:
      'Bình nước dung tích 500 ml, cao 22 cm, có thân inox và nắp PP, phù hợp mang nước uống cho một người.',
    guide:
      'Rửa bình trước khi đựng nước và đóng nắp cẩn thận khi di chuyển. Giữ bình theo chiều đứng khi mang theo. Vệ sinh và để khô sau mỗi lần sử dụng.',
  },
  'Bình nước quai xách 1.000 ml': {
    description:
      'Bình nước dung tích một lít, cao 28 cm, có thân inox, nắp PP và quai xách thuận tiện khi mang nước uống đi dã ngoại.',
    guide:
      'Rửa sạch bình trước khi sử dụng. Đóng nắp và sử dụng quai xách khi di chuyển. Vệ sinh thân bình và nắp sau mỗi chuyến đi, sau đó để khô.',
  },

  // HD - Hộp đựng thực phẩm
  'Hộp đựng thực phẩm 1.000 ml': {
    description:
      'Hộp đựng thực phẩm dung tích một lít, kích thước 20 × 14 × 7 cm, có thân và nắp PP cùng gioăng silicone, phù hợp đựng thức ăn mang đi picnic.',
    guide:
      'Rửa sạch hộp trước khi cho thực phẩm vào. Đóng nắp cẩn thận và đặt hộp ngay ngắn trong túi. Sau khi dùng, rửa sạch hộp, nắp và gioăng rồi để khô.',
  },
  'Hộp đựng thực phẩm 600 ml': {
    description:
      'Hộp đựng thực phẩm dung tích 600 ml, kích thước 16 × 11 × 6 cm, phù hợp đựng phần ăn nhỏ hoặc đồ ăn nhẹ mang theo.',
    guide:
      'Rửa sạch hộp trước khi sử dụng và đóng nắp sau khi đựng thực phẩm. Sắp xếp hộp gọn gàng trong túi picnic. Rửa sạch các bộ phận và để khô sau khi dùng.',
  },
  'Hộp đựng thực phẩm 1.500 ml': {
    description:
      'Hộp đựng thực phẩm dung tích 1,5 lít, kích thước 22 × 16 × 8 cm, phù hợp đựng lượng thức ăn lớn hơn cho chuyến dã ngoại.',
    guide:
      'Vệ sinh hộp trước khi đựng thức ăn. Đóng nắp cẩn thận và đặt hộp ngay ngắn trong túi đồ. Rửa sạch thân hộp, nắp và gioăng sau khi sử dụng.',
  },
  'Hộp đựng thực phẩm 2 ngăn 1.000 ml': {
    description:
      'Hộp nhựa PP dung tích một lít, kích thước 21 × 15 × 7 cm, có hai ngăn giúp phân chia các loại thực phẩm trong cùng một hộp.',
    guide:
      'Rửa sạch hộp trước khi sử dụng và chia thức ăn vào từng ngăn. Đóng nắp trước khi mang theo. Sau khi dùng, rửa kỹ các góc và ngăn hộp rồi để khô.',
  },

  // GN - Túi giữ nhiệt
  'Túi giữ nhiệt xách tay 15 lít': {
    description:
      'Túi giữ nhiệt dung tích 15 lít, kích thước 30 × 22 × 23 cm, sử dụng vải polyester, đệm PE và lớp lót phủ nhôm để hỗ trợ bảo quản thực phẩm khi di chuyển.',
    guide:
      'Xếp thực phẩm đã đóng hộp vào túi và sử dụng thêm túi đá lạnh khi cần giữ mát. Đóng túi trong quá trình di chuyển. Lau sạch lớp lót sau khi sử dụng và để túi khô thoáng.',
  },
  'Túi giữ nhiệt nhỏ 8 lít': {
    description:
      'Túi giữ nhiệt dung tích 8 lít, kích thước 25 × 18 × 18 cm, phù hợp mang đồ ăn nhẹ và đồ uống trong chuyến đi ngắn.',
    guide:
      'Sắp xếp thực phẩm và đồ uống đã đóng kín vào túi. Đóng túi khi di chuyển và hạn chế mở không cần thiết. Lau sạch bên trong, để khô thoáng trước khi bảo quản.',
  },
  'Túi giữ nhiệt nhóm 25 lít': {
    description:
      'Túi giữ nhiệt dung tích 25 lít, kích thước 36 × 26 × 27 cm, phù hợp mang nhiều hộp thức ăn và đồ uống cho nhóm đi picnic.',
    guide:
      'Sắp xếp các hộp thực phẩm ngay ngắn và tránh đặt vật nặng lên đồ dễ hỏng. Đóng túi khi di chuyển. Sau khi dùng, lấy toàn bộ đồ ra, lau sạch lớp lót và để khô.',
  },
  'Túi giữ nhiệt đeo vai 12 lít': {
    description:
      'Túi giữ nhiệt dung tích 12 lít, kích thước 28 × 20 × 22 cm, có thiết kế đeo vai phù hợp mang thực phẩm và đồ uống đi dã ngoại.',
    guide:
      'Xếp thực phẩm đã đóng kín vào túi và đóng túi trước khi di chuyển. Điều chỉnh cách đeo để mang túi thoải mái. Lau sạch lớp lót và để túi khô thoáng sau khi sử dụng.',
  },

  // VS - Vật dụng vệ sinh
  'Túi thu gom rác 20 lít cuộn 20 túi': {
    description:
      'Túi thu gom rác bằng nhựa PE, dung tích 20 lít, kích thước 45 × 50 cm, được đóng gói thành cuộn 20 túi để thu gom rác khi đi dã ngoại.',
    guide:
      'Mang theo số lượng túi phù hợp và mở túi khi cần thu gom rác. Không đựng vật sắc nhọn hoặc chất quá nóng. Buộc kín túi sau khi sử dụng và bỏ đúng nơi quy định.',
  },
  'Khăn giấy khô gói 100 tờ': {
    description:
      'Khăn giấy khô kích thước 18 × 20 cm, đóng gói 100 tờ, phù hợp lau tay và vệ sinh nhẹ trong các chuyến picnic.',
    guide:
      'Giữ gói khăn ở nơi khô ráo khi mang theo. Lấy lượng giấy vừa đủ mỗi lần sử dụng. Thu gom giấy đã dùng vào túi rác và bảo quản phần còn lại tránh ẩm.',
  },
  'Khăn lau vải dùng lại': {
    description:
      'Khăn lau bằng vải cotton kích thước 30 × 30 cm, phù hợp lau tay hoặc vệ sinh các vật dụng trong chuyến dã ngoại.',
    guide:
      'Gấp gọn khăn khi mang theo và làm ẩm khi cần lau bề mặt. Để riêng khăn đã dùng khỏi đồ sạch. Giặt sạch và phơi khô khăn trước lần sử dụng tiếp theo.',
  },
  'Túi thu gom rác 35 lít cuộn 15 túi': {
    description:
      'Túi thu gom rác bằng nhựa PE, dung tích 35 lít, kích thước 55 × 65 cm, đóng gói thành cuộn 15 túi, phù hợp thu gom lượng rác lớn hơn.',
    guide:
      'Mở túi và đặt tại vị trí thuận tiện để thu gom rác trong buổi picnic. Tránh đựng vật sắc nhọn hoặc chất quá nóng. Buộc kín và mang đến điểm thu gom rác sau chuyến đi.',
  },
  'Túi đựng đồ đã dùng 5 lít': {
    description:
      'Túi vải polyester dung tích 5 lít, kích thước 22 × 12 × 20 cm, phù hợp để phân riêng các vật dụng đã sử dụng trong chuyến dã ngoại.',
    guide:
      'Mang túi riêng cùng các vật dụng picnic. Cho đồ đã dùng vào túi để hạn chế tiếp xúc với đồ sạch. Lấy đồ ra, vệ sinh túi và để khô sau khi về.',
  },

  // PK - Phụ kiện tiện ích
  'Giỏ picnic có nắp 18 lít': {
    description:
      'Giỏ picnic dung tích 18 lít, kích thước 38 × 26 × 25 cm, làm từ mây và vải cotton, phù hợp mang các vật dụng phục vụ bữa ăn ngoài trời.',
    guide:
      'Sắp xếp đồ dùng và thực phẩm đã đóng hộp vào giỏ. Đóng nắp trước khi di chuyển và tránh mang quá nhiều đồ nặng. Lau sạch giỏ và để ở nơi khô thoáng sau khi sử dụng.',
  },
  'Bộ muỗng nĩa đũa cá nhân': {
    description:
      'Bộ muỗng, nĩa và đũa bằng inox đi kèm túi vải polyester, phù hợp sử dụng cho một người trong các bữa ăn ngoài trời.',
    guide:
      'Rửa sạch các dụng cụ trước khi sử dụng và mang theo trong túi vải. Sau bữa ăn, để riêng dụng cụ đã dùng khỏi đồ sạch. Rửa sạch, để khô rồi cho trở lại túi.',
  },
  'Túi tote đựng đồ picnic': {
    description:
      'Túi tote bằng vải canvas cotton, kích thước 38 × 12 × 40 cm, phù hợp mang các phụ kiện và vật dụng cần thiết cho chuyến picnic.',
    guide:
      'Xếp đồ dùng gọn gàng vào túi và phân bổ trọng lượng hợp lý. Tránh mang vật sắc nhọn có thể làm hỏng vải. Lấy đồ ra và vệ sinh túi sau khi sử dụng.',
  },
  'Kẹp cố định thảm bộ 4 chiếc': {
    description:
      'Bộ bốn kẹp bằng nhựa PP, mỗi chiếc có kích thước 12 × 3 cm, hỗ trợ cố định thảm picnic khi sử dụng ngoài trời.',
    guide:
      'Mang các kẹp cùng thảm picnic và bố trí tại các vị trí cần cố định. Kiểm tra độ chắc chắn trước khi sử dụng thảm. Tháo kẹp, lau sạch và cất giữ sau chuyến đi.',
  },
  'Dây đai cuộn thảm': {
    description:
      'Dây đai polyester rộng 2,5 cm, sử dụng khóa nhựa PP, hỗ trợ giữ thảm ở trạng thái cuộn gọn khi mang theo.',
    guide:
      'Cuộn thảm gọn rồi quấn dây đai quanh thảm. Cài khóa và điều chỉnh độ chặt vừa phải trước khi di chuyển. Tháo dây khi sử dụng thảm, lau sạch và để khô trước khi cất.',
  },
};
function validateScenarioAssignments(): void {
  const productNames = new Set(items.map(getProductName));
  const assignedNames = Object.keys(scenariosByProductName);
  for (const productName of productNames) {
    const scenarios = scenariosByProductName[productName];

    if (!scenarios || scenarios.length === 0) {
      throw new Error(
        `Missing scenarios for product: ${productName}`,
      );
    }

    if (new Set(scenarios).size !== scenarios.length) {
      throw new Error(
        `Duplicate scenarios for product: ${productName}`,
      );
    }
  }

  for (const productName of assignedNames) {
    if (!productNames.has(productName)) {
      throw new Error(
        `Unknown product in scenario mapping: ${productName}`,
      );
    }
  }
}

// Tạo slug từ tên Product
function makeSlug(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function getProductName(item: Item): string {
  return item.productName ?? item.name;
}

// Bốn cặp SKU dùng chung một Product theo mục 3.1
const variantPairs = [
  ['TM-002', 'TM-005'],
  ['BL-002', 'BL-005'],
  ['HD-001', 'HD-005'],
  ['GN-001', 'GN-004'],
] as const;

// Kiểm tra toàn bộ danh mục trước khi ghi database
function validateCatalog(): void {
  const groups = ['TM', 'BL', 'HD', 'GN', 'VS', 'PK'];
  const codes = items.map((item) => item.code);

  // 1. Chính xác 30 SKU
  if (items.length !== 30) {
    throw new Error('Catalog must contain exactly 30 SKUs');
  }

  // 2. Mã SKU không trùng
  if (new Set(codes).size !== 30) {
    throw new Error('Catalog contains duplicate SKU codes');
  }

  // 3. Mã SKU theo chuẩn TM-001, BL-001...
  for (const item of items) {
    if (!/^(TM|BL|HD|GN|VS|PK)-00[1-5]$/.test(item.code)) {
      throw new Error(`Invalid SKU code: ${item.code}`);
    }
  }

  // 4. Sáu nhóm, mỗi nhóm đúng năm SKU
  for (const group of groups) {
    const groupItems = items.filter((item) =>
      item.code.startsWith(`${group}-`)
    );

    if (groupItems.length !== 5) {
      throw new Error(`Group ${group} must contain 5 SKUs`);
    }

    for (let index = 1; index <= 5; index++) {
      const expected = `${group}-${String(index).padStart(3, '0')}`;

      if (!codes.includes(expected)) {
        throw new Error(`Missing SKU: ${expected}`);
      }
    }
  }

  // 5. Kiểm tra trường bắt buộc và giá trị số
  for (const item of items) {
    if (
      !item.name.trim() ||
      !item.material.trim() ||
      !item.color.trim() ||
      !item.unit.trim() ||
      !item.useType.trim()
    ) {
      throw new Error(`Missing required data: ${item.code}`);
    }

    if (!Number.isInteger(item.price) || item.price <= 0) {
      throw new Error(`Invalid price: ${item.code}`);
    }

    const integerFields = [
      'unitQty',
      'volumeMl',
      'capacityPeople',
    ] as const;

    for (const field of integerFields) {
      const value = item[field];

      if (
        value !== undefined &&
        (!Number.isInteger(value) || value <= 0)
      ) {
        throw new Error(`Invalid ${field}: ${item.code}`);
      }
    }

    const dimensionFields = [
      'lengthCm',
      'widthCm',
      'heightCm',
    ] as const;

    for (const field of dimensionFields) {
      const value = item[field];

      if (
        value !== undefined &&
        (!Number.isFinite(value) || value <= 0)
      ) {
        throw new Error(`Invalid ${field}: ${item.code}`);
      }
    }
  }

  // 6. Kiểm tra đúng bốn cặp biến thể
  for (const [firstCode, secondCode] of variantPairs) {
    const first = items.find((item) => item.code === firstCode);
    const second = items.find((item) => item.code === secondCode);

    if (!first || !second) {
      throw new Error(
        `Missing variant pair: ${firstCode}, ${secondCode}`
      );
    }

    const firstSlug = makeSlug(getProductName(first));
    const secondSlug = makeSlug(getProductName(second));

    if (firstSlug !== secondSlug) {
      throw new Error(
        `Variant pair must share Product: ${firstCode}, ${secondCode}`
      );
    }
  }

  // 7. Kiểm tra không ghép nhầm các SKU khác
  const slugGroups = new Map<string, string[]>();

  for (const item of items) {
    const slug = makeSlug(getProductName(item));
    const existingCodes = slugGroups.get(slug) ?? [];

    existingCodes.push(item.code);
    slugGroups.set(slug, existingCodes);
  }

  if (slugGroups.size !== 26) {
    throw new Error('Catalog must contain 26 unique Product slugs');
  }

  const expectedPairs = new Set(
    variantPairs.map(([a, b]) => [a, b].sort().join('|'))
  );

  for (const skuCodes of slugGroups.values()) {
    if (skuCodes.length === 1) {
      continue;
    }

    const pairKey = [...skuCodes].sort().join('|');

    if (skuCodes.length !== 2 || !expectedPairs.has(pairKey)) {
      throw new Error(
        `Unexpected Product variants: ${skuCodes.join(', ')}`
      );
    }
  }

  console.log('Catalog validated: 30 SKUs and 26 Products');
}

function validateProductContent(): void {
  const productNames = new Set(items.map(getProductName));

  for (const productName of productNames) {
    const content = contentByProductName[productName];

    if (
      !content ||
      !content.description.trim() ||
      !content.guide.trim()
    ) {
      throw new Error(
        `Missing description or guide for product: ${productName}`,
      );
    }
  }

  for (const productName of Object.keys(contentByProductName)) {
    if (!productNames.has(productName)) {
      throw new Error(
        `Unknown product in content mapping: ${productName}`,
      );
    }
  }

  console.log(
    `Product content validated: ${productNames.size} Products`,
  );
}
async function seedAdmin(): Promise<string | null> {
  const email = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD;

  if (!email || !password) {
    console.log(
      'Thiếu SEED_ADMIN_EMAIL hoặc SEED_ADMIN_PASSWORD; bỏ qua admin và RuleSet'
    );
    return null;
  }

  if (password.length < 8) {
    throw new Error('SEED_ADMIN_PASSWORD phải có ít nhất 8 ký tự');
  }
  const passwordHash = await hashPassword(password);

  const admin = await prisma.user.upsert({
    where: { email },
    update: {
      role: 'ADMIN',
    },
    create: {
      email,
      passwordHash,
      fullName: 'Admin',
      role: 'ADMIN',
    },
  });

  console.log('Admin seed completed');
  return admin.id;
}
// Kiểm tra dữ liệu thực tế sau khi upsert
async function verifyCatalogInDatabase(): Promise<void> {
  const [dbProducts, dbSkus] = await Promise.all([
    prisma.product.count(),
    prisma.sku.findMany({
      select: { code: true },
    }),
  ]);

  const expectedCodes = new Set(
    items.map((item) => `DAY-${item.code}`)
  );

  const actualCodes = new Set(dbSkus.map((sku) => sku.code));

  const missingCodes = [...expectedCodes].filter(
    (code) => !actualCodes.has(code)
  );

  const unexpectedCodes = [...actualCodes].filter(
    (code) => !expectedCodes.has(code)
  );

  if (
    dbProducts !== 26 ||
    dbSkus.length !== 30 ||
    missingCodes.length > 0 ||
    unexpectedCodes.length > 0
  ) {
    throw new Error(
      [
        `Database catalog mismatch: ${dbProducts} Products, ${dbSkus.length} SKUs`,
        `Missing SKU codes: ${missingCodes.join(', ') || 'none'}`,
        `Unexpected SKU codes: ${unexpectedCodes.join(', ') || 'none'}`,
      ].join('\n')
    );
  }

  console.log('Database verified: 26 Products and 30 SKUs');
}


async function seedRuleSet(adminId: string): Promise<void> {
  validateRules(rules);

  const existing = await prisma.ruleSet.findUnique({
    where: { version: 1 },
  });

  if (existing) {
    if (
      existing.status !== 'PUBLISHED' ||
      !Array.isArray(existing.rules) ||
      existing.rules.length !== 21
    ) {
      throw new Error(
        'RuleSet v1 already exists with unexpected data. Review it before publishing.'
      );
    }

    console.log('RuleSet v1 already published');
    return;
  }

  await prisma.ruleSet.upsert({
    where: { version: 1 },
    update: {},
    create: {
      version: 1,
      status: 'PUBLISHED',
      rules: rules.map((rule) => ({ ...rule })),
      createdById: adminId,
      publishedAt: new Date(),
      logs: {
        create: {
          actorId: adminId,
          action: 'PUBLISH',
        },
      },
    },
  });

  console.log('RuleSet v1 published: 21 rules');
}
async function main(): Promise<void> {
  // Kiểm tra dữ liệu trước khi ghi vào database
  validateCatalog();
  validateScenarioAssignments();
  validateProductContent();
  // Task #150: Seed 6 Category
  const categoryIds = new Map<string, string>();

  for (const [i, [code, name]] of categories.entries()) {
    const category = await prisma.category.upsert({
      where: { code },
      update: {
        name,
        sortOrder: i,
      },
      create: {
        code,
        name,
        sortOrder: i,
      },
    });

    categoryIds.set(code, category.id);
  }

  // Task #150: Seed 3 ShippingRate
  for (const rate of shippingRates) {
    await prisma.shippingRate.upsert({
      where: { zone: rate.zone },
      update: {
        fee: rate.fee,
        freeFromValue: rate.freeFromValue,
      },
      create: {
        zone: rate.zone,
        fee: rate.fee,
        freeFromValue: rate.freeFromValue,
      },
    });
  }

  // Task #151: Seed 26 Product và 30 Sku
  for (const item of items) {
    const group = item.code.split('-')[0];
    const categoryId = categoryIds.get(group);

    if (!categoryId) {
      throw new Error(`Unknown category: ${item.code}`);
    }

    const productName = getProductName(item);
    const slug = makeSlug(productName);

    // Đồng bộ thông tin cơ bản và nội dung sản phẩm
    const content = contentByProductName[productName];

    if (!content) {
      throw new Error(
        `Missing content for product: ${productName}`,
      );
    }

    const productData = {
      name: productName,
      categoryId,
      material: item.material,
      description: content.description,
      guide: content.guide,
    };

    const scenarios = scenariosByProductName[productName];

    if (!scenarios || scenarios.length === 0) {
      throw new Error(
        `Missing scenarios for product: ${productName}`,
      );
    }

    const product = await prisma.product.upsert({
      where: { slug },
      // Giữ nguyên scenarios do admin chỉnh sửa
      update: {
        ...productData,
      },
      // Chỉ gán scenarios khi tạo sản phẩm mới
      create: {
        slug,
        ...productData,
        scenarios,
      },
    });

    const code = `DAY-${item.code}`;

    // Không đưa stock và reserved vào skuData
    const skuData = {
      productId: product.id,
      color: item.color,
      price: item.price,
      unit: item.unit,
      unitQty: item.unitQty ?? 1,
      lengthCm: item.lengthCm ?? null,
      widthCm: item.widthCm ?? null,
      heightCm: item.heightCm ?? null,
      volumeMl: item.volumeMl ?? null,
      capacityPeople: item.capacityPeople ?? null,
      useType: item.useType,
      imageUrl: `/products/${code}.jpg`,
    };

    await prisma.sku.upsert({
      where: { code },

      // Không thay đổi tồn kho khi SKU đã tồn tại
      update: skuData,

      // Chỉ khởi tạo tồn kho ở lần tạo SKU đầu tiên
      create: {
        code,
        ...skuData,
        stock: 50,
        reserved: 0,
      },
    });
  }
  console.log('Product and Sku seed completed');

  // Kiểm tra số lượng và mã SKU thực tế trong database
  await verifyCatalogInDatabase();

  // TODO: Bước 4 - Admin
  // Task #152: Seed Admin
  const adminId = await seedAdmin();

  // Task #153: Seed RuleSet v1
  if (adminId) {
    await seedRuleSet(adminId);
  } else {
    console.warn(
      'Không có Admin từ biến môi trường; bỏ qua RuleSet v1'
    );
  }
}
await main().finally(() => prisma.$disconnect());

  // PRJ-P2-BD2-3.1 — Seed voucher DAYORA10
  const startsAt = new Date();
  const endsAt = new Date('2026-12-31T17:00:00.000Z');

  await prisma.voucher.upsert({
    where: {
      code: 'DAYORA10',
    },
    update: {},
    create: {
      code: 'DAYORA10',
      percentOff: 10,
      amountOff: null,
      maxDiscount: 50000,
      minOrderValue: 300000,
      usageLimit: 200,
      perUserLimit: 1,
      startsAt,
      endsAt,
      isActive: true,
    },
  });
  console.log('Seed voucher DAYORA10 thành công');
  // PRJ-P2-BD2-3.2 — Voucher giảm tiền cố định PICNIC50K
  await prisma.voucher.upsert({
    where: {
      code: 'PICNIC50K',
    },
    update: {},
    create: {
      code: 'PICNIC50K',
      percentOff: null,
      amountOff: 50000,
      maxDiscount: null,
      minOrderValue: 500000,
      usageLimit: 100,
      perUserLimit: 1,
      startsAt,
      endsAt,
      isActive: true,
    },
  });
// PRJ-P2-BD2-3.3 — Seed khuyến mãi mùa picnic
await prisma.promotion.upsert({
  where: {
    id: '0d3797d7-c916-4e43-aead-0667f73ad032',
  },
  update: {},
  create: {
    id: '0d3797d7-c916-4e43-aead-0667f73ad032',
    title: 'Ưu đãi mùa picnic',
    imageUrl: '/home/trip-picnic.jpg',
    linkUrl: '/san-pham',
    startsAt,
    endsAt,
    isActive: true,
  },
});

console.log('Seed khuyến mãi mùa picnic thành công');

  console.log('Seed voucher PICNIC50K thành công');

