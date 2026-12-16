/**
 * Nội dung mô tả và hướng dẫn sử dụng theo sản phẩm.
 */

// PRJ-P6-BD2-1.2 (#645)
// Nội dung sản phẩm dùng chung. Việc nạp tệp này không ghi vào database.

export const contentByProductName: Record<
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

/**
 * Chuẩn hóa tên tiếng Việt thành slug dùng để tra nội dung sản phẩm.
 */
export function makeSlug(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export const EXPECTED_PRODUCT_COUNT = 26;

export type ProductContent = {
  name: string;
  slug: string;
  description: string;
  guide: string;
};

/**
 * Trả nội dung sản phẩm theo tên và kiểm tra mục nội dung cần có.
 */
export function getProductContents(): ProductContent[] {
  const contents = Object.entries(
    contentByProductName,
  ).map(([name, content]) => ({
    name,
    slug: makeSlug(name),
    description: content.description,
    guide: content.guide,
  }));

  if (contents.length !== EXPECTED_PRODUCT_COUNT) {
    throw new Error('Expected exactly 26 products');
  }

  const slugs = new Set<string>();

  for (const content of contents) {
    if (
      !content.slug ||
      !content.description.trim() ||
      !content.guide.trim()
    ) {
      throw new Error(
        `Invalid product content: ${content.name}`,
      );
    }

    if (slugs.has(content.slug)) {
      throw new Error(
        `Duplicate product slug: ${content.slug}`,
      );
    }

    slugs.add(content.slug);
  }

  return contents.sort((a, b) =>
    a.slug.localeCompare(b.slug),
  );
}
