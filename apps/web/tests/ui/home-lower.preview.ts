import { test, expect } from '@playwright/test';
test.beforeEach(async ({request}) => { expect(await (await request.get('/api/health')).json()).toMatchObject({ service:'dayora-promotion-preview',realDatabase:false,externalWrites:false }); });

test('category strip pauses on hover and focus, with six real accessible destinations', async ({page},info) => {
  await page.emulateMedia({reducedMotion:'no-preference'}); await page.goto('/');
  const skip=page.getByRole('button',{name:/Bỏ qua giới thiệu/}); if(await skip.count()) await skip.click();
  const nav=page.getByRole('navigation',{name:'Nhóm hàng',exact:true});
  await expect(nav.getByRole('link')).toHaveCount(6);
  await nav.hover(); await expect(nav.locator('.strip-track')).toHaveCSS('animation-play-state','paused');
  const first=nav.getByRole('link').first(); await first.focus(); await expect(nav.locator('.strip-track')).toHaveCSS('animation-name','none');
  await expect(first).toHaveAttribute('href','/san-pham?category=TM');
  await page.screenshot({path:info.outputPath('category-strip.png')});
});

test('home shelf filters real category data and keeps sale prices and catalog links', async ({page,request},info) => {
  await page.goto('/'); const section=page.locator('#products');
  await section.getByRole('button',{name:'Bình nước và ly',exact:true}).click();
  const data=await (await request.get('/api/products?category=BL')).json();
  await expect(section.locator('.catalog-card')).toHaveCount(data.items.length);
  await expect(section.locator('.catalog-card--open').first()).toHaveCSS('background-color','rgba(0, 0, 0, 0)');
  await expect(section.locator('del')).toHaveCount(2);
  await expect(section.locator('.home-shelf-more')).toHaveAttribute('href','/san-pham?category=BL');
  await section.screenshot({path:info.outputPath('home-products-filtered.png')});
  await section.locator('.home-shelf-more').click(); await expect(page).toHaveURL(/san-pham\?category=BL$/);
});

test('kit demo preserves rule snapshots, missing items and budget warnings with deep links', async ({page},info) => {
  await page.goto('/'); const demo=page.locator('.kit-preview');
  await demo.getByRole('button',{name:'Picnic cả nhà 4 người cuối tuần',exact:true}).click();
  await expect(demo.locator('.kit-route-total strong')).toContainText('1.701.000');
  await expect(demo.locator('.kit-route-pick')).toHaveCount(7);
  await expect(demo.locator('.kit-preview-open')).toHaveAttribute('href',/scenario=PICNIC&people=4$/);
  await demo.getByRole('button',{name:'5 người đi biển Chủ nhật, tầm 900k, đã có 1 thảm 4 người',exact:true}).click();
  await expect(demo.getByText(/Bộ mẫu vượt ngân sách/)).toBeVisible();
  await expect(demo.getByText(/Còn 2 mục chưa có sản phẩm phù hợp/)).toBeVisible();
  await expect(demo.locator('.kit-preview-open')).toHaveAttribute('href',/ownedSeatingCapacity=4/);
  await page.screenshot({path:info.outputPath('kit-reference-layout.png')});
});

test('reference FAQ has the four exact questions and accessible independent animated answers', async ({page},info) => {
  await page.goto('/ve-chung-toi'); const faq=page.locator('.about-faq');
  const questions=['Phí giao hàng bao nhiêu?','Một đơn dùng được mấy mã giảm giá?','Có cần đăng nhập để xem hàng không?','Tạo bộ tính số lượng thế nào?'];
  await expect(faq.getByRole('button')).toHaveCount(4);
  for(const question of questions) { const button=faq.getByRole('button',{name:question,exact:true});await button.focus();await page.keyboard.press('Enter');await expect(button).toHaveAttribute('aria-expanded','true');expect(await button.getAttribute('aria-controls')).toBeTruthy(); }
  await expect(faq.getByRole('region')).toHaveCount(4);
  await expect(faq.getByText(/giỏ hàng tạm tính 30.000đ/)).toBeVisible();
  await expect(faq.getByText(/Voucher tính trên tiền hàng sau sale/)).toBeVisible();
  await faq.screenshot({path:info.outputPath('faq-all-open.png')});
  const first=faq.getByRole('button').first();await first.click();await expect(first).toHaveAttribute('aria-expanded','false');await expect(faq.getByRole('region')).toHaveCount(3);
});

test('scroll story changes chapter and its controls move between steps', async ({page},info) => {
  if(info.project.name==='mobile-390') { await page.goto('/'); const list=page.locator('.story-mobile ol'); await list.scrollIntoViewIfNeeded(); await expect(list.locator('li')).toHaveCount(4); await list.focus(); await page.keyboard.press('ArrowRight'); await expect.poll(()=>list.evaluate(el=>el.scrollLeft)).toBeGreaterThan(0); return; }
  await page.emulateMedia({reducedMotion:'no-preference'});await page.goto('/');await page.getByRole('button',{name:/Bỏ qua giới thiệu/}).click();
  const story=page.locator('#story');await story.locator('.story-tabs button').last().scrollIntoViewIfNeeded();
  await story.getByRole('button',{name:'Đổi món, đặt hàng',exact:true}).click();
  await expect(story.getByRole('button',{name:'Đổi món, đặt hàng',exact:true})).toHaveAttribute('aria-current','step');
  await expect(story.getByRole('heading',{name:'Đổi theo ý bạn rồi đặt',exact:true})).toBeVisible();
  await page.screenshot({path:info.outputPath('story-step-four.png')});
  await story.getByRole('button',{name:'Chọn chuyến đi',exact:true}).click();await expect(story.getByRole('heading',{name:'Hôm nay mình đi đâu?',exact:true})).toBeVisible();
});

test('trip cards, three offers, footer and back-to-top remain usable with reduced motion', async ({page},info) => {
  await page.goto('/');
  const trips=page.locator('.home-trip-grid');await expect(trips.getByRole('link')).toHaveCount(3);await expect(trips.getByRole('link').nth(2)).toHaveAttribute('href','/tao-bo?scenario=BEACH');
  await expect(page.locator('.home-promotion-list article')).toHaveCount(3);
  const footer=page.locator('.site-footer');await expect(footer.getByRole('link',{name:'Yêu cầu xóa dữ liệu'})).toHaveAttribute('href','/data-deletion/index.html');
  await footer.scrollIntoViewIfNeeded();await page.screenshot({path:info.outputPath('footer-and-cta.png')});
  const back=page.getByRole('button',{name:'Về đầu trang',exact:true});await expect(back).toBeVisible();await back.click();await expect.poll(()=>page.evaluate(()=>scrollY)).toBe(0);
  const fallback=page.locator('.story-mobile ol');await fallback.scrollIntoViewIfNeeded();await expect(fallback.locator('li')).toHaveCount(4);await fallback.focus();await page.keyboard.press('ArrowRight');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});
