// Kiểm tra thanh điều hướng, giới hạn di chuyển bằng phím Tab trong menu và khóa cuộn khi video giới thiệu đang chạy.

import { test, expect } from '@playwright/test';

test.beforeEach(async ({request}) => { expect(await (await request.get('/api/health')).json()).toMatchObject({service:'dayora-promotion-preview',realDatabase:false,externalWrites:false}); });

test('only home overlays its cover and navigation becomes light when scrolling', async ({page}, info) => {
  await page.goto('/');
  const header=page.locator('.site-header');
  await expect(page).toHaveTitle('DAYORA - Gói gọn đồ dùng, mở trọn cuộc vui');
  await expect(header).toHaveClass(/site-header--overlay/);
  await expect(header).toHaveCSS('background-color','rgba(0, 0, 0, 0)');
  const cover=await page.locator('.home-opening').boundingBox();
  expect(cover!.y).toBe(0);
  if(info.project.name==='desktop-1366') {
    expect(cover!.height).toBeLessThanOrEqual(900);
    const example=await page.locator('.home-hero-kit').boundingBox();
    expect(example!.y+example!.height).toBeLessThanOrEqual(cover!.height);
    expect(example!.y).toBeGreaterThan(0);
  }
  await page.evaluate(()=>scrollTo(0,500));
  await expect(header).not.toHaveClass(/site-header--overlay/);
  await page.screenshot({path:info.outputPath('header-scrolled.png')});
  await page.goto('/ve-chung-toi');
  await expect(page).toHaveTitle('Về chúng tôi - DAYORA');
  await expect(header).not.toHaveClass(/site-header--home/);
  await expect(header).toHaveCSS('position','sticky');
  await expect(page.locator('.home-opening')).toHaveCount(0);
  await expect(header.getByRole('button',{name:'Mở menu'})).toBeVisible();
});

test('drawer traps focus, closes with Escape or backdrop, and returns focus to its trigger', async ({page},info) => {
  await page.goto('/ve-chung-toi');
  const trigger=page.getByRole('button',{name:'Mở menu',exact:true});
  await trigger.click();
  const dialog=page.getByRole('dialog',{name:'Menu điều hướng'});
  await expect(dialog).toBeVisible();
  await expect(trigger).toHaveAttribute('aria-expanded','true');
  await expect(page.locator('html')).toHaveCSS('overflow','hidden');
  const close=dialog.getByRole('button',{name:'Đóng menu'});await expect(close).toBeFocused();
  for(let i=0;i<14;i++){ await page.keyboard.press('Tab');expect(await dialog.evaluate(el=>el.contains(document.activeElement))).toBe(true); }
  await page.keyboard.press('Shift+Tab');expect(await dialog.evaluate(el=>el.contains(document.activeElement))).toBe(true);
  await page.screenshot({path:info.outputPath('menu-open.png')});
  await page.keyboard.press('Escape');await expect(dialog).not.toBeVisible();await expect(trigger).toBeFocused();
  await expect(trigger).toHaveAttribute('aria-expanded','false');await expect(page.locator('html')).not.toHaveCSS('overflow','hidden');
  await trigger.click();await page.mouse.click(2,300);await expect(dialog).not.toBeVisible();await expect(trigger).toBeFocused();
});

test('guest menu links navigate to catalog, the trip anchor and sign-in without admin entries', async ({page}) => {
  await page.route('**/api/auth/me',route=>route.fulfill({status:401,contentType:'application/json',body:'{}'}));
  await page.goto('/ve-chung-toi');
  const dialog=page.locator('#site-menu');
  await page.getByRole('button',{name:'Mở menu',exact:true}).click();
  await expect(dialog.getByRole('link',{name:'Quản trị',exact:true})).toHaveCount(0);
  await expect(dialog.getByRole('link',{name:'Tài khoản',exact:true})).toHaveAttribute('href','/dang-nhap');
  await dialog.getByRole('link',{name:'Sản phẩm',exact:true}).click();
  await expect(page).toHaveURL(/\/san-pham$/);await expect(dialog).not.toBeVisible();await expect(page).toHaveTitle('Sản phẩm - DAYORA');
  await page.getByRole('button',{name:'Mở menu',exact:true}).click();await dialog.getByRole('link',{name:'Ba chuyến đi',exact:true}).click();
  await expect(page).toHaveURL(/\/#trips-title$/);await expect(dialog).not.toBeVisible();
  await expect(page.locator('#trips-title')).toBeInViewport();
  await page.getByRole('button',{name:'Mở menu',exact:true}).click();await dialog.getByRole('link',{name:'Tài khoản',exact:true}).click();
  await expect(page).toHaveURL(/\/dang-nhap$/);await expect(page).toHaveTitle('Đăng nhập - DAYORA');
});

test('customer cart badge updates while admin navigation remains role-gated', async ({page}) => {
  await page.route('**/api/auth/me',route=>route.fulfill({contentType:'application/json',body:JSON.stringify({id:'preview-customer',email:'customer@dayora.local',fullName:'Khách thử',role:'CUSTOMER'})}));
  let quantity=2;
  await page.route('**/api/cart',route=>route.fulfill({contentType:'application/json',body:JSON.stringify({items:[{quantity}],subtotal:0,warnings:[]})}));
  await page.goto('/ve-chung-toi');
  const header=page.locator('.site-header');
  await expect(header.getByRole('link',{name:'Giỏ hàng, 2 món',exact:true})).toBeVisible();
  await expect(header.locator('.site-header__account')).toHaveAttribute('href','/tai-khoan');
  await expect(header.getByRole('link',{name:'Quản trị',exact:true})).toHaveCount(0);
  quantity=3;await page.evaluate(()=>dispatchEvent(new Event('cart:changed')));
  await expect(header.getByRole('link',{name:'Giỏ hàng, 3 món',exact:true})).toBeVisible();
  await page.unroute('**/api/auth/me');await page.reload();
  await header.getByRole('button',{name:'Mở menu',exact:true}).click();
  await expect(page.locator('#site-menu').getByRole('link',{name:'Quản trị',exact:true})).toHaveAttribute('href','/admin');
});

test('back-to-top and its progress ring are shared by catalog and About, without duplicate home controls', async ({page},info) => {
  for(const route of ['/san-pham','/ve-chung-toi','/']) {
    await page.goto(route);await expect(page.getByRole('button',{name:'Về đầu trang',exact:true})).toHaveCount(0);
    await page.locator('.site-footer').scrollIntoViewIfNeeded();
    const button=page.getByRole('button',{name:'Về đầu trang',exact:true});await expect(button).toHaveCount(1);await expect(button).toBeVisible();
    const offset=Number(await button.locator('circle').last().getAttribute('stroke-dashoffset'));expect(offset).toBeLessThan(100);
    await expect(button).toHaveCSS('transform','none');
    await button.click();await expect.poll(()=>page.evaluate(()=>scrollY)).toBe(0);await expect(button).toHaveCount(0);
  }
  await page.emulateMedia({reducedMotion:'no-preference'});await page.goto('/ve-chung-toi');await page.locator('.site-footer').scrollIntoViewIfNeeded();
  const button=page.getByRole('button',{name:'Về đầu trang',exact:true});await button.hover();
  await expect.poll(()=>button.evaluate(el=>getComputedStyle(el).transform)).not.toBe('none');
  await page.screenshot({path:info.outputPath('shared-back-to-top-hover.png')});
});

test('menu root scroll lock does not clear the home intro lock', async ({page}) => {
  await page.emulateMedia({reducedMotion:'no-preference'});await page.goto('/');
  await expect(page.getByRole('button',{name:/Bỏ qua giới thiệu/})).toBeVisible();
  await page.getByRole('button',{name:'Mở menu',exact:true}).click();await expect(page.locator('html')).toHaveCSS('overflow','hidden');
  await page.keyboard.press('Escape');await expect(page.locator('#site-menu')).not.toBeVisible();await expect(page.locator('html')).not.toHaveCSS('overflow','hidden');
  await page.getByRole('button',{name:/Bỏ qua giới thiệu/}).click();await expect(page.locator('body')).not.toHaveCSS('overflow','hidden');
});
