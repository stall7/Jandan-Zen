// ==UserScript==
// @name         Jasond - 煎蛋网ZEN
// @namespace    http://tampermonkey.net/
// @version      1.2.5
// @description  去广告、简化网站元素
// @author       jasond
// @match        https://jandan.net/*
// @grant        GM_registerMenuCommand
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_download
// @grant        GM_xmlhttpRequest
// @connect      *
// @run-at       document-end
// @license      MIT
// ==/UserScript==

(function () {
    'use strict';

    // =========================================
    // 0. 智能路由检测
    // =========================================
    const path = location.pathname;
    const isArticlePage = /^\/p\/\d+/.test(path) || /^\/t\/\d+/.test(path);
    const isHomePage = path === '/' || path === '/index.php' || /^\/page\/\d+/.test(path);
    if (!isArticlePage) {
        document.documentElement.classList.add('jd-list-page');
    }
    if (isHomePage) {
        document.documentElement.classList.add('jd-home-page');
    }
    document.documentElement.classList.add(isArticlePage ? 'jd-article-page' : 'jd-section-page');
    if (path === '/treehole' || path.startsWith('/treehole/')) document.documentElement.classList.add('jd-treehole-page');
    if (path === '/top' || path.startsWith('/top/')) document.documentElement.classList.add('jd-top-page');

    // =========================================
    // 1. 定义跳转链接列表
    // =========================================
    const navLinks = [
        { name: '首页', url: 'https://jandan.net/' },
        { name: '树洞', url: 'https://jandan.net/treehole' },
        { name: '女装', url: 'https://jandan.net/beauty' },
        { name: '随手', url: 'https://jandan.net/ooxx' },
        { name: '无聊', url: 'https://jandan.net/pic' },
        { name: '鱼塘', url: 'https://jandan.net/new/forum' },
        { name: '热榜', url: 'https://jandan.net/top#tab=4hr' },
        { name: '吐槽', url: 'https://jandan.net/tucao' },
        { name: '用户', url: 'https://jandan.net/new/member' }
    ];
    function currentPageName() {
        const currentPath = location.pathname;
        if (currentPath === '/' || currentPath === '/index.php' || isHomePage) return '首页';
        const match = navLinks.find(link => {
            const base = new URL(link.url).pathname;
            return base !== '/' && (currentPath === base || currentPath.startsWith(base + '/'));
        });
        if (match) return match.name;
        if (currentPath.startsWith('/p/')) return '文章';
        if (currentPath.startsWith('/t/')) return '帖子';
        return '煎蛋';
    }

    // =========================================
    // 2. 注入全局 CSS 样式
    // =========================================
    let customHiddenRules = '';

    if (isHomePage) {
        customHiddenRules = `
            main > div:first-child { display: none !important; }
            .row.text-center { display: none !important; }
            a[href="/qa"], a[href^="https://jandan.net/qa"] { display: none !important; }
        `;
    } else if (['/qa', '/treehole', '/beauty', '/ooxx', '/pic'].some(p => path.startsWith(p))) {
        customHiddenRules = '.post { display: none !important; }';
    } else if (['/top', '/tucao'].some(p => path.startsWith(p))) {
        customHiddenRules = '.post-content { display: none !important; }';
    }

    const style = document.createElement('style');
    style.textContent = `
        /* =========================================
           终极隐藏：原生 Header、导航、广告、面包屑、大标题、投稿按钮全部干掉
           ========================================= */
        #header, .nav-tabs, #nav_top, #nav,
        #float-window, #main-warpper > .container > .row > aside,
        .jd-home-page .post-item:has(.adsbygoogle),
        .bg-dark.text-white.text-center.py-4, .ad-title,
        .breadcrumb, .page-title, main > h1.post-h1,
        .jd-home-page main .header-h1,
        .quick-form a.btn-secondary, a[href*="showQuickForm"],
        .post-content a[href*="/go/redirect/"],
        .post-content a[href*="jandan.net/go/"] {
            display: none !important;
        }

        /* --- 依据用户需求：按 URL 路径精准打击特定容器 --- */
        ${customHiddenRules}

        /* =========================================
           排版优化：解决顶部贴边与多余间隙问题
           ========================================= */
        main {
            margin-top: 0 !important;
            padding-top: 28px !important;
            padding-bottom: 80px !important;
        }
        .cp-pagenavi, .commentlist, #comments {
            margin-top: 0 !important;
        }

        /* --- 首页：居中内容列、统一条目节奏并保留舒适留白 --- */
        .jd-home-page body {
            overflow-x: hidden;
        }
        .jd-home-page main {
            width: min(100%, 1040px) !important;
            max-width: 1040px !important;
            flex: 0 1 1040px !important;
            margin: 0 auto !important;
            padding: 24px 32px 104px !important;
            box-sizing: border-box;
        }
        .jd-home-page main > .container,
        .jd-home-page main > .container-fluid,
        .jd-home-page #content {
            width: 100% !important;
            max-width: none !important;
            margin: 0 !important;
            padding: 0 !important;
        }
        .jd-home-page .post-item {
            width: 100% !important;
            margin: 0 !important;
            padding: 16px 0 !important;
            min-height: 0 !important;
            align-items: flex-start !important;
            gap: 24px;
        }
        .jd-home-page .post-item + .post-item {
            border-top: 1px solid rgba(0, 0, 0, 0.08) !important;
        }
        .jd-home-page .post-item img {
            max-width: 100%;
            height: auto;
        }
        .jd-home-page .post-item > .col-12 {
            display: grid;
            grid-template-columns: 3ch minmax(0, 1fr);
            gap: 8px 20px;
            padding: 0 !important;
            margin: 0 !important;
            min-height: 0 !important;
            align-content: start;
            min-width: 0;
        }
        .jd-home-page .post-item > .col-12:has(.post-thumb) {
            grid-template-columns: 3ch minmax(0, 1fr) 180px;
        }
        .jd-home-page .post-item .post-title,
        .jd-home-page .post-item .post-excerpt,
        .jd-home-page .post-item .post-tucao,
        .jd-home-page .post-item .post-comment-count {
            grid-column: 2;
            width: auto !important;
            max-width: 100%;
            margin: 0 !important;
            padding-left: 0 !important;
            padding-right: 0 !important;
            overflow-wrap: anywhere;
        }
        .jd-home-page .post-item .post-thumb {
            display: block !important;
            position: static !important;
            grid-column: 3;
            grid-row: 1 / span 3;
            width: 100% !important;
            height: auto !important;
            margin: 0 !important;
            align-self: start;
        }
        .jd-home-page .post-item .post-thumb img {
            display: block;
            width: 100% !important;
            height: auto !important;
            max-height: 130px;
            object-fit: contain;
            border-radius: 8px;
        }
        .jd-home-page .post-item .post-tucao {
            display: -webkit-box;
            -webkit-box-orient: vertical;
            -webkit-line-clamp: 3;
            overflow: hidden;
            line-height: 1.7 !important;
            margin: 0 !important;
        }
        .jd-home-page .post-item .post-comment-count {
            display: block !important;
            position: static !important;
            grid-column: 1;
            grid-row: 1;
            align-self: start;
            justify-self: end;
            top: auto !important;
            left: auto !important;
            right: auto !important;
            bottom: auto !important;
            width: auto !important;
            transform: none !important;
            font-size: 22px !important;
            line-height: 1.45 !important;
            text-align: right;
            white-space: nowrap;
        }
        .jd-home-page .post-item h2,
        .jd-home-page .post-item h3,
        .jd-home-page .post-item .title {
            margin-top: 0 !important;
            margin-bottom: 0 !important;
            line-height: 1.45 !important;
        }
        .jd-home-page .post-item p {
            margin: 0 0 12px !important;
            line-height: 1.75 !important;
        }

        /* 首页新闻卡片：统一阅读节奏，内容按实际长度自然展开。 */
        .jd-home-page body { background: #fff; }
        .jd-home-page .post-list { display: flex; flex-direction: column; gap: 10px; }
        .jd-home-page .post-list .date-row {
            width: 100%; margin: 22px 0 2px !important; padding: 0 4px;
            color: #777b7e; font-size: 15px; font-weight: 700;
        }
        .jd-home-page .post-list .date-row:first-child { margin-top: 0 !important; }
        .jd-home-page .post-list .date-row > .col-12 { padding: 0; }
        .jd-home-page .post-list .post-item {
            box-sizing: border-box; margin: 0 !important; padding: 18px 20px !important;
            height: 168px; overflow-y: auto; cursor: pointer;
            background: #fff; border: 1px solid #e9eae8 !important;
            border-radius: 14px; box-shadow: 0 3px 12px rgba(26, 35, 32, .035);
            transition: background-color .2s ease, border-color .2s ease, box-shadow .2s ease;
        }
        .jd-home-page .post-list .post-item:hover {
            border-color: #d7dcd8 !important; box-shadow: 0 5px 18px rgba(26, 35, 32, .07);
        }
        .jd-home-page .post-item > .col-12 { column-gap: 16px; row-gap: 7px; }
        .jd-home-page .post-item .post-title { font-size: 18px; }
        .jd-home-page .post-item .post-title a:hover {
            color: inherit !important; text-decoration: none !important;
        }
        .jd-home-page .post-item .post-excerpt { color: #727a80; line-height: 1.6; }
        .jd-home-page .post-item .post-tucao {
            display: block; overflow: visible; -webkit-line-clamp: unset;
            color: #646d71; line-height: 1.6 !important;
        }
        .jd-home-page .post-item .post-comment-count {
            color: #a4adb1; font-size: 16px !important; font-weight: 600;
        }
        .jd-home-page .post-item .post-thumb img {
            aspect-ratio: 3 / 2; height: auto !important; max-height: none;
            object-fit: cover; background: #f1f2f0;
        }
        @media (max-width: 720px) {
            .jd-home-page .post-list .post-item { height: 230px; padding: 15px !important; }
            .jd-home-page .post-item > .col-12 { column-gap: 10px; }
            .jd-home-page .post-item .post-title { font-size: 16px; }
            .jd-home-page .post-item .post-thumb img { max-height: none; }
        }

        @media (max-width: 720px) {
            .jd-home-page main {
                padding: 14px 16px 96px !important;
            }
            .jd-home-page .post-item {
                padding: 14px 0 !important;
                gap: 14px;
            }
            .jd-home-page .post-item > .col-12:has(.post-thumb) {
                grid-template-columns: 3ch minmax(0, 1fr);
            }
            .jd-home-page .post-item .post-thumb {
                grid-column: 2;
                grid-row: auto;
                max-width: 180px;
            }
            #jd-quick-nav {
                right: 6px;
                bottom: 92px;
                max-height: calc(100vh - 112px);
                overflow-y: auto;
            }
            #jd-page-nav {
                bottom: 18px;
                width: calc(100% - 32px);
                justify-content: center;
                gap: 8px;
            }
            .jd-page-btn {
                min-width: 0;
                padding: 9px 16px;
            }
        }

        /* =========================================
           基因级去线规则
           ========================================= */
        hr { display: none !important; }

        main, #content, #comments, .container, .row, [class*="col-"],
        .bg-white, .post-item, .cp-pagenavi, .page-nav {
            border: none !important; box-shadow: none !important; outline: none !important;
        }

        .top-nav {
            border: none !important; box-shadow: none !important; margin-top: 0 !important;
        }

        .border, .border-top, .border-bottom, .border-start, .border-end,
        .shadow, .shadow-sm, .rounded, .rounded-3,
        .nav, .nav-item, .nav-link {
            border: none !important; box-shadow: none !important;
        }
        main > div, main > form, #content > div, #content > form, #comments > div,
        h2, h3, h4, .title {
            border: none !important; box-shadow: none !important;
        }

        .title::after, .title::before,
        .top-nav::after, .top-nav::before,
        .post-neighbor-nav::after, .post-neighbor-nav::before { display: none !important; }

        main :not(input):not(textarea):not(button):not(select)[style*="border"],
        #content :not(input):not(textarea):not(button):not(select)[style*="border"] {
            border: none !important;
        }
        .post, .entry-header, .entry-content, .entry-footer,
        .post-navigation, .nav-single, .nav-previous, .nav-next, .post-neighbor-nav,
        .comments-title, #reply-title, .comment-respond, .post-info, .post-meta {
            border: none !important; box-shadow: none !important; outline: none !important;
        }
        main ul, main ol, main li, #content ul, #content ol, #content li,
        #comments ul, #comments ol, #comments li,
        [class*="comment"], [id^="comment-"], [class*="tucao"] {
            border: none !important; border-top: none !important; border-bottom: none !important;
            box-shadow: none !important; outline: none !important;
        }

        /* --- 悬浮翻页面板 (底部居中) --- */
        .jd-home-page .page-navi-btn { display: none !important; }
        .jd-side-page {
            position: fixed; top: 50%; transform: translateY(-50%);
            z-index: 8999; padding: 12px 18px;
            color: #a0a7af !important; font: 64px/1 sans-serif;
            text-decoration: none !important;
        }
        .jd-side-page:hover { color: #e65100 !important; }
        #jd-side-prev { left: 8px; }
        #jd-side-next { right: 8px; }
        @media (max-width: 1200px) {
            .jd-side-page { display: none; }
        }
        #jd-page-nav {
            position: fixed; bottom: 30px; left: 50%; transform: translateX(-50%);
            display: flex; gap: 12px; z-index: 9000;
        }
        .jd-page-btn {
            background: rgba(255, 255, 255, 0.97) !important;
            backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px);
            border: 1px solid rgba(255, 255, 255, 0.5) !important;
            border-top: 1px solid rgba(255, 255, 255, 0.8) !important;
            border-radius: 20px;
            box-shadow: 0 8px 32px rgba(0, 0, 0, 0.08), inset 0 1px 2px rgba(255, 255, 255, 0.8) !important;
            padding: 10px 24px; color: #333 !important; font-size: 14px; font-weight: 800;
            cursor: pointer; transition: all 0.2s ease; user-select: none; white-space: nowrap;
            text-decoration: none !important; display: flex; align-items: center; justify-content: center;
        }
        .jd-page-btn:hover:not(.disabled) {
            background: #fff !important;
            box-shadow: 0 8px 16px rgba(0, 0, 0, 0.1), inset 0 1px 2px rgba(255, 255, 255, 0.9) !important;
            color: #e65100 !important;
        }
        .jd-page-btn.disabled {
            opacity: 0.35; cursor: not-allowed; pointer-events: none;
        }
        .jd-page-number {
            display: none; /* 默认隐藏，有数据时加上 .show 类显示 */
            align-items: center; justify-content: center;
            padding: 0 18px; color: #111; font-size: 15px; font-weight: 900;
            background: rgba(255, 255, 255, 0.97); border-radius: 20px;
            backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px);
            border: 1px solid rgba(255, 255, 255, 0.4) !important;
            box-shadow: inset 0 1px 2px rgba(255, 255, 255, 0.6) !important;
            user-select: none;
        }
        .jd-page-number.show {
            display: flex;
        }
        html.jd-custom-pagination main :is(.page-nav, .cp-pagenavi) { display: none !important; }
        @media (max-width: 720px) {
            #jd-page-nav { gap: 4px; width: max-content; max-width: calc(100vw - 16px); }
            #jd-page-nav .jd-page-btn { padding: 8px; font-size: 12px; }
        }

        /* --- 右下角液态玻璃导航栏 --- */
        #jd-quick-nav {
            position: fixed; right: 8px; bottom: 40px;
            background: linear-gradient(135deg, rgba(255, 255, 255, 0.15), rgba(255, 255, 255, 0.02));
            backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px);
            border: 1px solid rgba(255, 255, 255, 0.2) !important;
            border-top: 1px solid rgba(255, 255, 255, 0.5) !important;
            border-left: 1px solid rgba(255, 255, 255, 0.5) !important;
            border-radius: 18px;
            box-shadow: 0 8px 32px rgba(0, 0, 0, 0.08), inset 0 1px 2px rgba(255, 255, 255, 0.4) !important;
            z-index: 9000; display: flex; flex-direction: column; align-items: center;
            padding: 10px 6px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; gap: 4px;
        }
        .jd-glass-btn {
            text-decoration: none !important; color: #333 !important; font-size: 13px; font-weight: 600;
            padding: 6px 14px; border-radius: 10px; background: rgba(255, 255, 255, 0.1);
            border: 1px solid transparent !important;
            box-shadow: inset 0 1px 1px rgba(255, 255, 255, 0.2) !important;
            transition: all 0.2s ease; white-space: nowrap; display: block; text-align: center;
            width: 100%; box-sizing: border-box; cursor: pointer;
        }
        .jd-glass-btn:hover {
            background: rgba(255, 255, 255, 0.3) !important; border: 1px solid rgba(255, 255, 255, 0.6) !important;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05), inset 0 1px 2px rgba(255, 255, 255, 0.8) !important;
            transform: scale(1.05);
            color: #e65100 !important;
        }
        .jd-glass-btn.active {
            background: rgba(255, 249, 226, 0.85) !important; border: 1px solid #e8c95a !important;
            box-shadow: inset 0 1px 3px rgba(255, 255, 255, 0.9), 0 2px 6px rgba(164, 125, 15, 0.12) !important;
            font-weight: 800; color: #765400 !important; text-shadow: none;
        }
        .jd-glass-divider {
            width: 80%; height: 1px; background: rgba(255, 255, 255, 0.2);
            margin: 2px 0; box-shadow: 0 1px 0 rgba(0,0,0,0.02) !important; border: none !important;
        }

        /* --- 居中弹出的液态玻璃设置面板 --- */
        #jd-modal-overlay {
            position: fixed; top: 0; left: 0; width: 100vw; height: 100vh;
            background: rgba(0, 0, 0, 0.2); backdrop-filter: blur(4px); -webkit-backdrop-filter: blur(4px);
            z-index: 9998; opacity: 0; pointer-events: none; transition: opacity 0.3s ease;
        }
        #jd-settings-modal {
            position: fixed; top: 50%; left: 50%; transform: translate(-50%, -45%) scale(0.95);
            width: 320px;
            background: linear-gradient(135deg, rgba(255, 255, 255, 0.8), rgba(255, 255, 255, 0.5));
            backdrop-filter: blur(32px); -webkit-backdrop-filter: blur(32px);
            border: 1px solid rgba(255, 255, 255, 0.6) !important;
            border-top: 1px solid rgba(255, 255, 255, 0.9) !important;
            border-left: 1px solid rgba(255, 255, 255, 0.9) !important;
            border-radius: 20px;
            box-shadow: 0 20px 50px rgba(0, 0, 0, 0.15), inset 0 1px 2px rgba(255, 255, 255, 0.9) !important;
            padding: 24px; color: #333; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
            z-index: 9999; opacity: 0; pointer-events: none;
            transition: all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1);
        }
        #jd-modal-overlay.show, #jd-settings-modal.show {
            opacity: 1; pointer-events: auto;
        }
        #jd-settings-modal.show {
            transform: translate(-50%, -50%) scale(1);
        }
        .jd-modal-header {
            display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;
        }
        .jd-modal-title { font-size: 18px; font-weight: 800; color: #111; }
        .jd-modal-close {
            cursor: pointer; font-size: 20px; color: #888; transition: color 0.2s;
            line-height: 1; width: 24px; height: 24px; text-align: center;
        }
        .jd-modal-close:hover { color: #e65100; }
        .jd-setting-group { margin-bottom: 20px; }
        .jd-setting-label {
            font-size: 14px; font-weight: 700; color: #333; padding-bottom: 8px; margin-bottom: 10px;
            border-bottom: 1px solid rgba(0, 0, 0, 0.08) !important;
        }
        .jd-radio-item {
            display: flex; align-items: center; gap: 8px; font-size: 14px; font-weight: 500;
            color: #555; cursor: pointer; margin-bottom: 10px; transition: color 0.2s;
        }
        .jd-radio-item:hover { color: #e65100; }
        .jd-radio-item input[type="radio"] { accent-color: #e65100; cursor: pointer; margin: 0; }
        .jd-empty-state { text-align: center; color: #888; font-size: 14px; font-weight: 600; padding: 20px 0; }

        /* 其他页面沿用首页的内容列和阅读节奏；不裁切完整评论。 */
        html:not(.jd-home-page) main {
            width: 100% !important;
            max-width: 960px !important;
            flex: 0 1 960px !important;
            margin: 0 auto !important;
            padding: 24px 32px 104px !important;
            box-sizing: border-box !important;
            min-width: 0;
        }
        .jd-article-page main {
            max-width: 860px !important;
            flex-basis: 860px !important;
        }
        html:not(.jd-home-page) main > .container,
        html:not(.jd-home-page) main > .container-fluid,
        html:not(.jd-home-page) main #content {
            width: 100% !important; max-width: 100% !important;
            margin: 0 !important; padding: 0 !important;
            box-sizing: border-box;
        }
        html:not(.jd-home-page) main .post-h1 {
            padding: 0 !important; margin: 0 0 16px !important;
            font-size: clamp(24px, 3vw, 32px);
            line-height: 1.45; font-weight: 750; overflow-wrap: anywhere;
        }
        html:not(.jd-home-page) main .post-meta {
            margin: 0 0 20px !important; color: #858b93;
            font-size: 13px; line-height: 1.6;
        }
        html:not(.jd-home-page) main .post-content {
            font-size: 16px; line-height: 1.85; overflow-wrap: anywhere;
        }
        html:not(.jd-home-page) main .post-content p { margin: 0 0 18px; }
        html:not(.jd-home-page) main .post-content :is(img, video),
        html:not(.jd-home-page) #jandan-app video {
            max-width: 100% !important; height: auto; border-radius: 8px;
        }
        html:not(.jd-home-page) main .post-content blockquote {
            margin: 20px 0; padding: 14px 18px; background: #f7f8fa;
            border-radius: 8px; color: #626973;
        }
        html:not(.jd-home-page) #jandan-app {
            width: 100%; min-width: 0; margin-top: 24px;
            font-size: 15px; line-height: 1.75; overflow-wrap: anywhere;
        }
        html:not(.jd-home-page) .jdcomment-row {
            margin: 0 !important; padding: 18px 0 !important;
        }
        html:not(.jd-home-page) .jdcomment-row + .jdcomment-row {
            border-top: 1px solid rgba(0, 0, 0, 0.08) !important;
        }
        html:not(.jd-home-page) .jdcomment-content {
            padding: 8px 0 !important; line-height: 1.75 !important;
            overflow-wrap: anywhere;
        }
        html:not(.jd-home-page) .jdcomment-content :is(img, video) {
            max-width: 100% !important; height: auto; border-radius: 8px;
        }
        html:not(.jd-home-page) .jdcomment-author,
        html:not(.jd-home-page) .jdcomment-function {
            color: #858b93; font-size: 12px; line-height: 1.6;
        }
        html:not(.jd-home-page) .comment-form button {
            width: auto !important; max-width: 100%;
            margin: 10px 0 !important; padding: 8px 20px;
            border-radius: 16px; background: #f7f8fa; color: #333;
        }
        html:not(.jd-home-page) :is(.commentlist, .comment-list) {
            padding-left: 0; margin-bottom: 24px; list-style: none;
        }
        html:not(.jd-home-page) :is(.commentlist, .comment-list) > li {
            padding: 18px 0 !important; margin: 0 !important;
        }
        html:not(.jd-home-page) :is(.commentlist, .comment-list) > li + li {
            border-top: 1px solid rgba(0, 0, 0, 0.08) !important;
        }
        html:not(.jd-home-page) main :is(textarea, .form-control, .form-select) {
            max-width: 100%; box-sizing: border-box; border-radius: 8px;
            border: 1px solid #e2e5e9 !important;
            background: #fff; color: #333; padding: 10px 12px;
        }
        html:not(.jd-home-page) main :is(textarea, .form-control, .form-select):focus {
            border-color: #b7bec7 !important;
            outline: 2px solid rgba(183, 190, 199, 0.25) !important;
            outline-offset: 2px;
        }
        html:not(.jd-home-page) main :is(.page-nav, .cp-pagenavi) {
            display: flex; flex-wrap: wrap; align-items: center;
            justify-content: center; gap: 8px; padding: 16px 0;
        }
        html:not(.jd-home-page) main :is(.page-nav, .cp-pagenavi) a {
            border-radius: 16px; background: #f7f8fa;
            padding: 6px 12px; text-decoration: none; color: #333;
        }
        /* 设置项由脚本菜单提供，隐藏原容器时一并去掉其内边距。 */
        main .quick-form:has(.jandan-quick-settings) { display: none !important; }
        .comment-content > .jd-empty-comment-body { display: none !important; }
        /* 保留段落分隔，收起正文末尾和连续换行中的多余空行。 */
        .comment-content > div:first-child:not(.img-container) > br:last-child,
        .comment-content > div:first-child:not(.img-container) > br:has(+ br:last-child),
        .comment-content > div:first-child:not(.img-container) > br + br + br { display: none; }
        #jd-quick-nav { background: rgba(255, 255, 255, 0.97); }
        @media (min-width: 721px) and (max-width: 1180px) {
            html:not(.jd-home-page) main {
                padding-right: 100px !important;
            }
        }
        @media (max-width: 720px) {
            html:not(.jd-home-page) main { padding: 16px 16px 104px !important; }
            #jd-quick-nav {
                top: 8px; bottom: auto; right: 8px; left: 8px;
                flex-direction: row; justify-content: flex-start;
                overflow-x: auto; overflow-y: hidden; max-height: none;
                padding: 6px; gap: 2px; border-radius: 14px;
            }
            #jd-quick-nav .jd-glass-btn { width: auto; flex: 0 0 auto; padding: 7px 10px; }
            #jd-quick-nav .jd-glass-divider { display: none; }
            html body main { margin-top: 56px !important; }
            #jd-settings-modal { width: min(320px, calc(100vw - 32px)); box-sizing: border-box; }
        }
        /* 悬浮按钮模式：收起时不占用正文宽度。 */
        #jd-nav-toggle {
            display: none; position: fixed; right: 16px; bottom: 24px; z-index: 9001;
            width: 48px; height: 48px; padding: 0; border: 1px solid #e4e6e9;
            border-radius: 50%; background: #fafafa; color: #333; font-size: 13px; font-weight: 600;
            box-shadow: 0 4px 18px rgba(0, 0, 0, .12); cursor: pointer;
        }
        #jd-nav-toggle:focus-visible, #jd-quick-nav a:focus-visible {
            outline: 2px solid #e65100 !important; outline-offset: 3px;
        }
        html.jd-nav-compact #jd-nav-toggle { display: block; }
        html.jd-nav-compact #jd-nav-toggle { bottom: 82px; }
        #jd-top-button { display: none; }
        html.jd-nav-compact #jd-top-button {
            display: flex; position: fixed; right: 16px; bottom: 24px; z-index: 9001;
            width: 48px; height: 48px; align-items: center; justify-content: center;
            padding: 0; border-radius: 50%; color: #333; font-size: 13px;
            font-weight: 600; cursor: pointer;
        }
        #jd-top-button:focus-visible { outline: 2px solid #e65100 !important; outline-offset: 3px; }
        #jd-top-button:disabled, #jd-quick-nav .jd-nav-top[aria-disabled="true"] {
            opacity: .35; cursor: not-allowed;
        }
        html.jd-nav-compact #jd-quick-nav .jd-glass-divider,
        html.jd-nav-compact #jd-quick-nav .jd-nav-top { display: none; }
        html.jd-nav-compact #jd-quick-nav {
            display: none; position: fixed; top: auto; left: auto; right: 16px; bottom: 140px;
            flex-direction: column; align-items: stretch; max-height: min(70vh, 500px);
            overflow: auto; padding: 8px; border-radius: 16px;
        }
        html.jd-nav-compact #jd-quick-nav.jd-nav-open { display: flex; }
        html.jd-nav-compact #jd-quick-nav .jd-glass-btn {
            width: 100%; padding: 8px 16px;
        }
        @media (max-width: 720px) {
            html.jd-nav-compact body main { margin-top: 0 !important; }
            html.jd-nav-compact #jd-top-button { bottom: 18px; }
            html.jd-nav-compact #jd-nav-toggle { bottom: 76px; }
            html.jd-nav-compact #jd-quick-nav { bottom: 134px; max-height: calc(100vh - 158px); }
        }
        /* 参考 Glisse 的玻璃层次：模糊、色彩和边缘高光。 */
        html[data-jd-glass="off"] { --jd-glass-alpha: .98; --jd-glass-blur: 0px; --jd-glass-sat: 100%; }
        html[data-jd-glass="light"] { --jd-glass-alpha: .58; --jd-glass-blur: 8px; --jd-glass-sat: 125%; }
        html[data-jd-glass="medium"] { --jd-glass-alpha: .38; --jd-glass-blur: 12px; --jd-glass-sat: 150%; }
        html[data-jd-glass="strong"] { --jd-glass-alpha: .18; --jd-glass-blur: 6px; --jd-glass-sat: 175%; }
        #jd-quick-nav, #jd-nav-toggle, #jd-top-button, #jd-settings-modal, #jd-page-nav .jd-page-btn, #jd-page-nav .jd-page-number {
            background: rgba(250, 251, 252, var(--jd-glass-alpha, .68)) !important;
            -webkit-backdrop-filter: blur(var(--jd-glass-blur, 20px)) saturate(var(--jd-glass-sat, 150%));
            backdrop-filter: blur(var(--jd-glass-blur, 20px)) saturate(var(--jd-glass-sat, 150%));
            border: 1px solid rgba(255, 255, 255, .5) !important;
            box-shadow: 0 5px 20px rgba(34, 39, 46, .15), inset 0 1px 1px rgba(255, 255, 255, .85), inset 0 -1px 2px rgba(70, 80, 95, .18), inset 1px 0 2px rgba(255, 255, 255, .32) !important;
        }
        #jd-nav-toggle svg, #jd-top-button svg { width: 17px; height: 17px; display: block; margin: auto; }
        @supports not (backdrop-filter: blur(1px)) {
            #jd-quick-nav, #jd-nav-toggle, #jd-top-button, #jd-settings-modal, #jd-page-nav .jd-page-btn, #jd-page-nav .jd-page-number {
                background: rgba(250, 251, 252, .97) !important;
            }
        }
        /* 放在通用去线规则之后，确保卡片边框和悬停反馈生效。 */
        html.jd-home-page .post-list .post-item {
            border: 1px solid #e6e9e6 !important;
            box-shadow: 0 3px 12px rgba(26,35,32,.04) !important;
        }
        html.jd-home-page .post-list .post-item:hover,
        html.jd-home-page .post-list .post-item:focus-within {
            background: #fff9e2 !important; border-color: #e8c95a !important;
            box-shadow: 0 7px 22px rgba(164,125,15,.16) !important;
        }
        html.jd-treehole-page main .comment.comment-row {
            box-sizing: border-box; margin: 0 0 10px !important; padding: 18px 20px !important;
            background: #fff; border: 1px solid #e6e9e6 !important; border-radius: 14px;
            box-shadow: 0 3px 12px rgba(26,35,32,.04) !important;
        }
        html.jd-treehole-page main .comment.comment-row .comment-content { overflow-wrap: anywhere; }
        .jd-home-page .post-item .post-comment-count { line-height: 1.45 !important; align-self: start; padding-top: 3px !important; }
        .jd-home-page .post-item .post-title { line-height: 1.45 !important; }
        .jd-article-page main .post-meta { margin-bottom: 8px !important; }
        .jd-article-page main .post-content { margin-top: 0 !important; padding-top: 0 !important; }
        .jd-article-page main .post-content > div > blockquote:first-child { margin-top: 8px !important; }
        .comment-meta > div:first-child { display: flex; align-items: center; flex-wrap: wrap; gap: 4px; }
        .comment-meta .create-time { line-height: 1.4; }
        .comment-content > div:first-child:not(.img-container) > br:first-child,
        .comment-content > div:first-child:not(.img-container) > br:first-child + br { display: none; }
        .jd-side-page, .page-navi-btn { display: none !important; }
        .comment-content .img-container > div:has(> a.img-link) { display: none !important; }
        .comment-meta .right-meta { display: flex; align-items: center; justify-content: flex-end; margin-left: auto; gap: 8px; }
        .jd-image-download { position: relative; display: inline-flex; align-items: center; }
        .jd-image-download > button {
            appearance: none; display: inline-flex; align-items: center; justify-content: center;
            width: 36px; height: 36px; padding: 8px; border: 0; border-radius: 9px;
            background: transparent; color: #aaa; cursor: pointer;
        }
        .jd-image-download > button:hover { color: var(--jandan-red-light); }
        .jd-image-download > button:focus-visible { color: var(--jandan-red-light); outline: 2px solid currentColor; outline-offset: -2px; }
        .jd-image-download svg { width: 18px; height: 18px; }
        .jd-image-download-menu { position: absolute; right: 0; top: 100%; z-index: 50; min-width: 140px;
            max-height: 50vh; overflow: auto; padding: 6px; border: 1px solid #e6e8e5;
            border-radius: 10px; background: #fff; box-shadow: 0 6px 20px rgba(0,0,0,.12); }
        .jd-image-download-menu[hidden] { display: none; }
        .jd-image-download-menu button { display: block; width: 100%; padding: 9px 12px;
            border: 0; background: transparent; text-align: left; white-space: nowrap; cursor: pointer; }
        .jd-image-download-menu button:hover, .jd-image-download-menu button:focus-visible { background: #fff9e2; }
        .comment-content .img-frame img { cursor: zoom-in; }
        html.jd-top-page .top-nav { display: none !important; }
        #jd-top-tabs {
            position: fixed; z-index: 9000; left: 50%; bottom: 30px; transform: translateX(-50%);
            display: flex; gap: 6px; max-width: calc(100vw - 112px); overflow-x: auto;
            padding: 12px 16px 18px; margin: 0; scrollbar-width: thin;
            background: transparent !important; border: 0 !important; box-shadow: none !important;
        }
        #jd-top-tabs a {
            flex: 0 0 auto; padding: 10px 14px; border-radius: 20px; color: #333;
            background: rgba(250,251,252,var(--jd-glass-alpha,.68)) !important;
            -webkit-backdrop-filter: blur(var(--jd-glass-blur,20px)) saturate(var(--jd-glass-sat,150%));
            backdrop-filter: blur(var(--jd-glass-blur,20px)) saturate(var(--jd-glass-sat,150%));
            border: 1px solid rgba(255,255,255,.5) !important;
            box-shadow: 0 5px 20px rgba(34,39,46,.15), inset 0 1px 1px rgba(255,255,255,.85), inset 0 -1px 2px rgba(70,80,95,.18) !important;
            text-decoration: none; white-space: nowrap; font-size: 13px; font-weight: 700;
        }
        #jd-top-tabs a[aria-current="page"] { color: #765400; background: rgba(255,249,226,.9) !important; border-color: #e8c95a !important; }
        #jd-top-tabs a:focus-visible { outline: 2px solid #e65100; outline-offset: 2px; }
        @media (max-width: 720px) {
            html.jd-treehole-page main .comment.comment-row { padding: 15px !important; }
            #jd-top-tabs { bottom: 18px; max-width: calc(100vw - 104px); }
            #jd-top-tabs a { padding: 8px 10px; font-size: 12px; }
        }
        /* 所有悬浮控件共用尺寸、材质和底部基线。 */
        #jd-page-nav { bottom: 24px; align-items: center; gap: 8px; }
        #jd-top-tabs { bottom: 24px; padding: 0; overflow: visible; align-items: center; gap: 8px; }
        #jd-page-nav .jd-page-btn, #jd-page-nav .jd-page-number, #jd-top-tabs a,
        html.jd-nav-compact #jd-nav-toggle, html.jd-nav-compact #jd-top-button {
            box-sizing: border-box; height: 44px; min-height: 44px;
            display: flex; align-items: center; justify-content: center;
            border-radius: 14px; color: #343536 !important;
            font-family: inherit; font-size: 13px; line-height: 1; font-weight: 700;
            background: rgba(250,251,252,var(--jd-glass-alpha,.68)) !important;
            -webkit-backdrop-filter: blur(var(--jd-glass-blur,20px)) saturate(var(--jd-glass-sat,150%));
            backdrop-filter: blur(var(--jd-glass-blur,20px)) saturate(var(--jd-glass-sat,150%));
            border: 1px solid rgba(255,255,255,.65) !important;
            box-shadow: 0 4px 16px rgba(34,39,46,.11), inset 0 1px 1px rgba(255,255,255,.85) !important;
            transition: background-color .2s ease, border-color .2s ease, box-shadow .2s ease;
        }
        #jd-page-nav .jd-page-number:not(.show) { display: none; }
        #jd-page-nav .jd-page-btn, #jd-top-tabs a { padding: 0 16px; }
        #jd-page-nav .jd-page-number { padding: 0 15px; }
        html.jd-nav-compact #jd-nav-toggle, html.jd-nav-compact #jd-top-button { width: 48px; }
        html.jd-nav-compact #jd-top-button { bottom: 24px; }
        html.jd-nav-compact #jd-nav-toggle { bottom: 76px; }
        html.jd-nav-compact #jd-quick-nav { bottom: 128px; }
        #jd-top-tabs a[aria-current="page"], #jd-quick-nav .jd-glass-btn.active {
            color: #765400 !important; background: rgba(255,249,226,.9) !important;
            border-color: #e8c95a !important;
        }
        #jd-page-nav .jd-page-btn:hover:not(.disabled), #jd-top-tabs a:hover,
        html.jd-nav-compact #jd-nav-toggle:hover, html.jd-nav-compact #jd-top-button:hover:not(:disabled) {
            color: #765400 !important; background: rgba(255,249,226,.9) !important;
            border-color: #e8c95a !important;
        }
        #jd-nav-toggle:focus-visible, #jd-top-button:focus-visible, #jd-top-tabs a:focus-visible,
        #jd-page-nav a:focus-visible, #jd-quick-nav a:focus-visible {
            outline: 2px solid #d8a91d !important; outline-offset: 2px;
        }
        @media (max-width: 720px) {
            #jd-page-nav, #jd-top-tabs { bottom: 18px; }
            #jd-page-nav { max-width: calc(100vw - 112px); gap: 6px; }
            #jd-top-tabs { max-width: calc(100vw - 112px); overflow-x: auto; padding: 8px 8px 12px; bottom: 6px; }
            #jd-page-nav .jd-page-btn, #jd-top-tabs a { padding: 0 11px; }
            html.jd-nav-compact #jd-top-button { bottom: 18px; }
            html.jd-nav-compact #jd-nav-toggle { bottom: 70px; }
            html.jd-nav-compact #jd-quick-nav { bottom: 122px; max-height: calc(100vh - 146px); }
        }
    `;
    document.head.appendChild(style);

    function updateTopTabs() {
        if (!document.documentElement.classList.contains('jd-top-page')) return;
        const original = document.querySelector('.top-nav');
        if (!original) return;
        const originalLinks = Array.from(original.querySelectorAll('a[href]'));
        if (!originalLinks.length) return;
        let tabs = document.getElementById('jd-top-tabs');
        if (!tabs) {
            tabs = document.createElement('nav');
            tabs.id = 'jd-top-tabs';
            tabs.setAttribute('aria-label', '热榜分类');
            document.body.appendChild(tabs);
        }
        const signature = originalLinks.map(link => [link.textContent.trim(), link.href, link.getAttribute('aria-current')].join('|')).join(';');
        if (tabs.dataset.signature === signature) return;
        tabs.replaceChildren(...originalLinks.map(link => {
            const copy = document.createElement('a');
            copy.href = link.href;
            copy.textContent = link.textContent.trim();
            if (link.getAttribute('aria-current') === 'page' || link.closest('.current')) copy.setAttribute('aria-current', 'page');
            return copy;
        }));
        tabs.dataset.signature = signature;
        tabs.querySelector('[aria-current="page"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }

    // =========================================
    // 3. 清理页面结构 & 移除广告
    // =========================================
    document.querySelectorAll('.ad-title').forEach(el => {
        const postItem = el.closest('.post-item.row');
        if (postItem) postItem.remove();
    });
    const memberOverlay = document.evaluate('/html/body/div[1]/div/div[2]/i', document, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null).singleNodeValue;
    if (memberOverlay) memberOverlay.remove();
    const mainEl = document.querySelector('main');
    // 侧栏由样式隐藏，避免删除新版动态页面所管理的节点。

    if (mainEl) {
        mainEl.style.marginTop = '0px';
        mainEl.style.paddingTop = '0px';
    }

    // =========================================
    // 4. 构建右下角导航栏
    // =========================================
    if (isHomePage) {
        document.addEventListener('click', event => {
            if (event.defaultPrevented || event.button !== 0 || event.target.closest('a, button, input, textarea, select, label') || window.getSelection()?.toString()) return;
            const card = event.target.closest('.post-list .post-item');
            const link = card && card.querySelector('.post-title a[href]');
            if (!link) return;
            if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) {
                window.open(link.href, '_blank', 'noopener');
            } else {
                link.click();
            }
        });
    }
    const navContainer = document.createElement('div');
    navContainer.id = 'jd-quick-nav';
    document.body.appendChild(navContainer);

    navLinks.forEach(link => {
        const a = document.createElement('a');
        a.href = link.url;
        a.textContent = link.name;
        a.className = 'jd-glass-btn';
        if (link.name === currentPageName()) a.classList.add('active');
        navContainer.appendChild(a);
    });

    const divider = document.createElement('div');
    divider.className = 'jd-glass-divider';
    navContainer.appendChild(divider);

    const topBtn = document.createElement('a');
    topBtn.textContent = '顶部';
    topBtn.className = 'jd-glass-btn jd-nav-top';
    topBtn.addEventListener('click', e => {
        e.preventDefault();
        if (topBtn.getAttribute('aria-disabled') !== 'true') window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    navContainer.appendChild(topBtn);

    const navToggle = document.createElement('button');
    navToggle.id = 'jd-nav-toggle';
    navToggle.type = 'button';
    navToggle.textContent = currentPageName();
    navToggle.setAttribute('aria-label', '打开导航');
    navToggle.setAttribute('aria-controls', 'jd-quick-nav');
    navToggle.setAttribute('aria-expanded', 'false');
    document.body.appendChild(navToggle);

    const standaloneTopBtn = document.createElement('button');
    standaloneTopBtn.id = 'jd-top-button';
    standaloneTopBtn.type = 'button';
    standaloneTopBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V6M6.5 11.5 12 6l5.5 5.5M5 4h14"/></svg>';
    standaloneTopBtn.setAttribute('aria-label', '返回顶部');
    standaloneTopBtn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
    document.body.appendChild(standaloneTopBtn);
    function updateTopButton() {
        const atTop = window.scrollY <= 0;
        standaloneTopBtn.disabled = atTop;
        topBtn.setAttribute('aria-disabled', String(atTop));
        topBtn.tabIndex = atTop ? -1 : 0;
    }
    window.addEventListener('scroll', updateTopButton, { passive: true });
    updateTopButton();

    function setNavOpen(open) {
        navContainer.classList.toggle('jd-nav-open', open);
        navToggle.setAttribute('aria-expanded', String(open));
        navToggle.setAttribute('aria-label', currentPageName() + (open ? '，关闭导航' : '，打开导航'));
        navToggle.textContent = currentPageName();
    }
    function setNavMode(mode) {
        const compact = mode === 'compact';
        document.documentElement.classList.toggle('jd-nav-compact', compact);
        setNavOpen(false);
        GM_setValue('jd_nav_mode', compact ? 'compact' : 'sidebar');
    }
    navToggle.addEventListener('click', event => {
        event.stopPropagation();
        setNavOpen(!navContainer.classList.contains('jd-nav-open'));
    });
    document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && navContainer.classList.contains('jd-nav-open')) {
            setNavOpen(false);
            navToggle.focus();
        }
    });
    document.addEventListener('click', event => {
        if (navContainer.classList.contains('jd-nav-open') && !navContainer.contains(event.target) && !navToggle.contains(event.target)) setNavOpen(false);
    });
    setNavMode(GM_getValue('jd_nav_mode', 'sidebar'));

    // =========================================
    // 5. 构建居中设置弹窗 Modal
    // =========================================
    const overlay = document.createElement('div');
    overlay.id = 'jd-modal-overlay';
    document.body.appendChild(overlay);

    const modal = document.createElement('div');
    modal.id = 'jd-settings-modal';
    modal.innerHTML = `
        <div class="jd-modal-header">
            <div class="jd-modal-title">⚙ 页面设置</div>
            <div class="jd-modal-close" id="jd-modal-close">✕</div>
        </div>
        <div id="jd-settings-content">
            <div class="jd-empty-state">正在提取设置项...</div>
        </div>
    `;
    document.body.appendChild(modal);

    const closeBtn = document.getElementById('jd-modal-close');
    const contentArea = document.getElementById('jd-settings-content');
    const glassLevels = ['off', 'light', 'medium', 'strong'];
    function setGlassLevel(level) {
        const selected = glassLevels.includes(level) ? level : 'medium';
        document.documentElement.dataset.jdGlass = selected;
        GM_setValue('jd_glass_level', selected);
    }
    setGlassLevel(GM_getValue('jd_glass_level', 'medium'));

    const closeModal = () => {
        overlay.classList.remove('show');
        modal.classList.remove('show');
    };
    closeBtn.addEventListener('click', closeModal);
    overlay.addEventListener('click', closeModal);

    GM_registerMenuCommand('⚙ 设置 (图床/动图)', () => {
        extractSettings();
        renderSettingsUI();
        overlay.classList.add('show');
        modal.classList.add('show');
    });

    // =========================================
    // 6. 高级探针：侦测设置项
    // =========================================
    let origImgRadios = [];
    let origGifRadios = [];
    let settingsFound = false;
    let gifAutoPlay = GM_getValue('jd_gif_autoplay', false);
    const gifAttempts = new WeakMap();
    const expandedImages = new WeakSet();

    function downloadImage(url) {
        const path = new URL(url).pathname.split('/').pop() || 'jandan-image';
        let name;
        try { name = decodeURIComponent(path); } catch (_) { name = path; }
        const mobile = /Android/i.test(navigator.userAgent);
        const showMobileFallback = file => {
            const existing = document.getElementById('jd-image-save-fallback');
            if (existing) existing.remove();
            const notice = document.createElement('div');
            notice.id = 'jd-image-save-fallback';
            notice.setAttribute('role', 'status');
            Object.assign(notice.style, { position: 'fixed', zIndex: '10001', left: '50%', bottom: '90px', transform: 'translateX(-50%)', background: '#fff', color: '#333', padding: '14px 18px', borderRadius: '12px', boxShadow: '0 4px 20px rgba(0,0,0,.2)', maxWidth: '90vw', textAlign: 'center' });
            notice.appendChild(document.createTextNode(file ? '图片已准备好，可通过系统菜单保存。 ' : '当前浏览器无法直接保存，请打开原图后长按图片保存。 '));
            if (file) {
                const share = document.createElement('button');
                share.type = 'button';
                share.textContent = '保存图片';
                share.addEventListener('click', () => {
                    navigator.share({ files: [file] }).then(() => notice.remove()).catch(error => {
                        if (error.name !== 'AbortError') showMobileFallback();
                    });
                });
                notice.appendChild(share);
                notice.appendChild(document.createTextNode(' '));
            }
            const link = document.createElement('a');
            link.href = url;
            link.target = '_blank';
            link.rel = 'noopener';
            link.textContent = '打开原图';
            notice.appendChild(link);
            const close = document.createElement('button');
            close.type = 'button';
            close.textContent = '关闭';
            close.style.marginLeft = '12px';
            close.addEventListener('click', () => notice.remove());
            notice.appendChild(close);
            document.body.appendChild(notice);
        };
        const fallback = () => {
            if (mobile) { showMobileFallback(); return; }
            if (typeof GM_download !== 'function') {
                window.open(url, '_blank', 'noopener');
                return;
            }
            try {
                GM_download({ url, name, saveAs: false, onerror: () => window.open(url, '_blank', 'noopener') });
            } catch (_) {
                window.open(url, '_blank', 'noopener');
            }
        };
        if (!mobile) { fallback(); return; }
        // 先解析图床重定向，避免 Android 下载器直接访问入口地址。
        if (typeof GM_xmlhttpRequest !== 'function') { fallback(); return; }
        try {
            GM_xmlhttpRequest({
                method: 'GET', url, responseType: 'blob', timeout: 30000,
                onload: response => {
                    if (response.status < 200 || response.status >= 300) { fallback(); return; }
                    // Via 7.5 支持下载页面内的 Blob，优先保存已获取的原始数据。
                    if (response.response instanceof Blob && response.response.size) {
                        const objectUrl = URL.createObjectURL(response.response);
                        const link = document.createElement('a');
                        link.href = objectUrl;
                        link.download = name;
                        document.body.appendChild(link);
                        link.click();
                        link.remove();
                        setTimeout(() => URL.revokeObjectURL(objectUrl), 120000);
                        return;
                    }
                    const resolved = response.finalUrl || response.responseURL;
                    const shareFallback = () => {
                        if (response.response instanceof Blob && response.response.size && typeof File === 'function' && navigator.share && navigator.canShare) {
                            const file = new File([response.response], name, { type: response.response.type || 'application/octet-stream' });
                            if (navigator.canShare({ files: [file] })) { showMobileFallback(file); return; }
                        }
                        fallback();
                    };
                    if (!resolved || resolved === url || typeof GM_download !== 'function') { shareFallback(); return; }
                    try {
                        GM_download({ url: resolved, name, saveAs: false, onerror: shareFallback, ontimeout: shareFallback });
                    } catch (_) { shareFallback(); }
                },
                onerror: fallback, ontimeout: fallback
            });
        } catch (_) { fallback(); }
    }

    function addImageActions() {
        document.querySelectorAll('.comment.comment-row').forEach(comment => {
            const originals = Array.from(comment.querySelectorAll('.comment-content .img-container a.img-link[href]'));
            const meta = comment.querySelector('.comment-meta .right-meta');
            if (!originals.length || !meta || meta.querySelector('.jd-image-download')) return;
            const wrapper = document.createElement('span');
            wrapper.className = 'jd-image-download';
            const button = document.createElement('button');
            button.type = 'button';
            button.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v11m-4-4 4 4 4-4M5 16v3h14v-3"/></svg>';
            button.setAttribute('aria-label', originals.length === 1 ? '下载图片' : '选择要下载的图片');
            button.title = originals.length === 1 ? '下载图片' : '选择要下载的图片';
            const download = original => downloadImage(original.href);
            wrapper.appendChild(button);
            if (originals.length === 1) {
                button.addEventListener('click', () => download(originals[0]));
            } else {
                const menu = document.createElement('div');
                menu.className = 'jd-image-download-menu';
                menu.hidden = true;
                button.setAttribute('aria-expanded', 'false');
                originals.forEach((original, index) => {
                    const item = document.createElement('button');
                    item.type = 'button';
                    item.textContent = '下载图片 ' + (index + 1);
                    item.addEventListener('click', () => { menu.hidden = true; button.setAttribute('aria-expanded', 'false'); download(original); });
                    menu.appendChild(item);
                });
                button.addEventListener('click', () => { menu.hidden = !menu.hidden; button.setAttribute('aria-expanded', String(!menu.hidden)); });
                wrapper.appendChild(menu);
            }
            meta.appendChild(wrapper);
        });
    }
    document.addEventListener('click', event => {
        document.querySelectorAll('.jd-image-download-menu:not([hidden])').forEach(menu => {
            if (!menu.parentElement.contains(event.target)) {
                menu.hidden = true;
                menu.parentElement.querySelector('button').setAttribute('aria-expanded', 'false');
            }
            });
    });
    document.addEventListener('click', event => {
        if (!event.isTrusted || event.button !== 0) return;
        const img = event.target.closest('.comment-content .img-frame img');
        const original = img && img.closest('.img-container')?.querySelector('a.img-link[href]');
        if (!original) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        window.open(original.href, '_blank', 'noopener');
    }, true);

    function expandImages() {
        // 等待网站完成水合后调用原生点击，保留图片原有的缩放和动图逻辑。
        if (!document.documentElement.hasAttribute('data-jd-ready') && document.querySelector('#__nuxt')) return;
        document.querySelectorAll('.comment-content .img-frame img.img-min').forEach(img => {
            if (expandedImages.has(img) || !img.complete || !img.naturalWidth) return;
            expandedImages.add(img);
            img.click();
        });
    }

    function autoPlayGifs() {
        if (!gifAutoPlay) return;
        // 新版热榜和评论区分别使用不同的播放控件；等待页面完成水合。
        if (!document.documentElement.hasAttribute('data-jd-ready') && document.querySelector('#__nuxt')) return;
        document.querySelectorAll('.hot-gif-play, .img-container .gif-overlay').forEach(button => {
            if (!button.isConnected) return;
            const lastAttempt = gifAttempts.get(button) || 0;
            if (Date.now() - lastAttempt < 5000) return;
            if (button.querySelector('.bi-hourglass') || button.getAttribute('aria-label') === '加载中') return;
            gifAttempts.set(button, Date.now());
            button.click();
        });
    }

    function getRadioText(radio) {
        let text = '';
        let curr = radio.nextSibling;
        while (curr) {
            if (curr.nodeType === 3) text += curr.textContent;
            else if (curr.tagName === 'INPUT') break;
            curr = curr.nextSibling;
        }
        text = text.trim().replace(/^[：:]+/, '').trim();
        if (!text) {
            if (radio.value === '0') text = '通道1 (全球适用)';
            if (radio.value === '1') text = '通道2 (国内优化)';
            if (radio.value === 'true') text = '开启';
            if (radio.value === 'false') text = '关闭';
        }
        return text;
    }

    function extractSettings() {
        if (settingsFound) return;
        const quickForm = document.querySelector('.jandan-quick-settings, .quick-form');
        if (!quickForm) return;

        const allRadios = quickForm.querySelectorAll('input[type="radio"]');
        if (allRadios.length === 0) return;

        const isNewSettings = quickForm.classList.contains('jandan-quick-settings');
        if (isNewSettings) {
            quickForm.querySelectorAll('.jandan-setting-row').forEach(row => {
                const label = row.querySelector('.jandan-setting-label');
                if (!label) return;
                const radios = Array.from(row.querySelectorAll('input[type="radio"]'));
                if (label.textContent.includes('图床')) origImgRadios = radios;
                if (label.textContent.includes('动图')) origGifRadios = radios;
            });
            settingsFound = origImgRadios.length > 0 || origGifRadios.length > 0;
            return;
        }

        quickForm.querySelectorAll('label').forEach(label => {
            const text = label.textContent || '';
            if (text.includes('图床线路') || text.includes('动图自动加载')) {
                label.style.display = 'none';
            }
        });

        allRadios.forEach(r => {
            const parentP = r.closest('p, div');
            if (parentP && parentP.classList.contains('quick-form') === false) {
                parentP.style.display = 'none';
            }

            if (['0', '1', '2'].includes(r.value)) {
                if (!origImgRadios.includes(r)) origImgRadios.push(r);
            } else if (['true', 'false'].includes(r.value)) {
                if (!origGifRadios.includes(r)) origGifRadios.push(r);
            }
        });

        if (origImgRadios.length > 0 || origGifRadios.length > 0) {
            settingsFound = true;
            renderSettingsUI();
        }
    }

    function renderSettingsUI() {
        const compactNav = document.documentElement.classList.contains('jd-nav-compact');
        let html = `<div class="jd-setting-group"><div class="jd-setting-label">导航展示方式</div>
            <label class="jd-radio-item"><input type="radio" name="jd_nav_mode" value="sidebar" ${!compactNav ? 'checked' : ''}> 固定导航</label>
            <label class="jd-radio-item"><input type="radio" name="jd_nav_mode" value="compact" ${compactNav ? 'checked' : ''}> 悬浮按钮（点击展开）</label></div>`;
        const selectedGlass = document.documentElement.dataset.jdGlass;
        html += `<div class="jd-setting-group"><div class="jd-setting-label">液态玻璃强度</div>`;
        [['off', '关闭'], ['light', '轻'], ['medium', '中'], ['strong', '强']].forEach(([value, label]) => {
            html += `<label class="jd-radio-item"><input type="radio" name="jd_glass_level" value="${value}" ${selectedGlass === value ? 'checked' : ''}> ${label}</label>`;
        });
        html += '</div>';
        if (origImgRadios.length > 0) {
            html += `<div class="jd-setting-group"><div class="jd-setting-label">🖼️ 图床线路选择</div>`;
            origImgRadios.forEach((r) => {
                const isChecked = r.checked ? 'checked' : '';
                html += `<label class="jd-radio-item"><input type="radio" name="jd_img_route" value="${r.value}" ${isChecked}> ${getRadioText(r)}</label>`;
            });
            html += `</div>`;
        }
        html += `<div class="jd-setting-group"><div class="jd-setting-label">▶️ 动图自动加载</div>
            <label class="jd-radio-item"><input type="radio" name="jd_gif_load" value="on" ${gifAutoPlay ? 'checked' : ''}> 开启</label>
            <label class="jd-radio-item"><input type="radio" name="jd_gif_load" value="off" ${!gifAutoPlay ? 'checked' : ''}> 关闭</label></div>`;

        contentArea.innerHTML = html;
        contentArea.querySelectorAll('input[name="jd_nav_mode"]').forEach(radio => {
            radio.addEventListener('change', event => setNavMode(event.target.value));
        });
        contentArea.querySelectorAll('input[name="jd_glass_level"]').forEach(radio => {
            radio.addEventListener('change', event => setGlassLevel(event.target.value));
        });

        contentArea.querySelectorAll('input[name="jd_img_route"]').forEach(myRadio => {
            myRadio.addEventListener('change', (e) => {
                const targetOrig = origImgRadios.find(orig => orig.value === e.target.value);
                if (targetOrig) targetOrig.click();
            });
        });
        contentArea.querySelectorAll('input[name="jd_gif_load"]').forEach(myRadio => {
            myRadio.addEventListener('change', (e) => {
                gifAutoPlay = e.target.value === 'on';
                GM_setValue('jd_gif_autoplay', gifAutoPlay);
                const targetOrig = origGifRadios.find(orig => orig.value === e.target.value || orig.value === String(gifAutoPlay));
                if (targetOrig) targetOrig.click();
                autoPlayGifs();
            });
        });
    }

    // =========================================
    // 7. 全局强制渲染翻页 UI 及平滑 DOM 更新
    // =========================================
    const isExcluded = ['/new/member', '/top', '/new/forum', '/tucao'].some(p => path.startsWith(p));

    function updatePaginationUI() {
        if (isExcluded) return;
        document.documentElement.classList.add('jd-custom-pagination');

        let prevUrl = null;
        let nextUrl = null;
        let displayPage = null;

        // 【规则1：首页逻辑】
        if (isHomePage) {
            let currentPage = 1;
            const match = path.match(/^\/page\/(\d+)/);
            if (match) currentPage = parseInt(match[1]);

            if (currentPage > 1) prevUrl = currentPage === 2 ? '/' : '/page/' + (currentPage - 1);
            nextUrl = '/page/' + (currentPage + 1);
            displayPage = currentPage;
        }
        // 使用原站的真实分页链接。
        else if (!isArticlePage) {
            let activePageEl = document.querySelector('.page-nav .active, .cp-pagenavi .current');
            if (activePageEl) {
                let num = parseInt(activePageEl.textContent.trim());
                if (!isNaN(num)) {
                    displayPage = num;

                    const nav = activePageEl.closest('.page-nav, .cp-pagenavi');
                    nav.querySelectorAll('a[href]').forEach(a => {
                        const label = a.textContent.trim().toUpperCase();
                        if (/^(PREV|上一页|上一頁|«|‹)$/.test(label)) prevUrl = a.href;
                        if (/^(NEXT|下一页|下一頁|»|›)$/.test(label)) nextUrl = a.href;
                    });
                }
            }
        }
        // 【规则3：文章详情页】
        else {
            document.querySelectorAll('.post-neighbor-nav a[href]').forEach(a => {
                if (a.querySelector('.bi-arrow-return-left') || !a.closest('.float-end')) prevUrl = a.href;
                if (a.querySelector('.bi-arrow-return-right') || a.closest('.float-end')) nextUrl = a.href;
            });
            document.querySelectorAll('.post-navigation a, .nav-single a, .post-neighbor-nav a, a[rel="prev"], a[rel="next"]').forEach(a => {
                let txt = a.textContent.toUpperCase();
                if (a.rel === 'next' || txt.includes('上一篇') || txt.includes('PREV')) prevUrl = a.href;
                if (a.rel === 'prev' || txt.includes('下一篇') || txt.includes('NEXT')) nextUrl = a.href;
            });
        }

        window.jdPrevUrl = prevUrl;
        window.jdNextUrl = nextUrl;

        // 核心修复：只创建一次 DOM，后续仅修改属性，彻底解决重渲染导致的悬停鬼畜问题
        let pageNav = document.getElementById('jd-page-nav');
        if (!pageNav) {
            pageNav = document.createElement('div');
            pageNav.id = 'jd-page-nav';
            pageNav.innerHTML = `
                <a class="jd-page-btn jd-page-prev disabled">PREV</a>
                <span class="jd-page-number"></span>
                <a class="jd-page-btn jd-page-next disabled">NEXT</a>
            `;
            document.body.appendChild(pageNav);
        }

        const prevBtn = pageNav.querySelector('.jd-page-prev');
        const nextBtn = pageNav.querySelector('.jd-page-next');
        const numSpan = pageNav.querySelector('.jd-page-number');

        // 平滑更新状态
        if (prevUrl) {
            if (prevBtn.getAttribute('href') !== prevUrl) prevBtn.setAttribute('href', prevUrl);
            prevBtn.classList.remove('disabled');
        } else {
            prevBtn.removeAttribute('href');
            prevBtn.classList.add('disabled');
        }

        if (nextUrl) {
            if (nextBtn.getAttribute('href') !== nextUrl) nextBtn.setAttribute('href', nextUrl);
            nextBtn.classList.remove('disabled');
        } else {
            nextBtn.removeAttribute('href');
            nextBtn.classList.add('disabled');
        }

        if (displayPage !== null) {
            if (numSpan.textContent !== String(displayPage)) numSpan.textContent = displayPage;
            if (!numSpan.classList.contains('show')) numSpan.classList.add('show');
        } else {
            if (numSpan.classList.contains('show')) numSpan.classList.remove('show');
        }
    }

    // 键盘监听防跳页处理：仅接管首页
    let isNavigating = false;
    document.addEventListener('keydown', function (e) {
        if (['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;

        if (!isHomePage) return;

        if (e.key === 'ArrowLeft' && window.jdPrevUrl && !isNavigating) {
            e.preventDefault();
            e.stopPropagation();
            e.stopImmediatePropagation();
            isNavigating = true;
            window.location.href = window.jdPrevUrl;
        } else if (e.key === 'ArrowRight' && window.jdNextUrl && !isNavigating) {
            e.preventDefault();
            e.stopPropagation();
            e.stopImmediatePropagation();
            isNavigating = true;
            window.location.href = window.jdNextUrl;
        }
    }, true);

    // 核心轮询扫描器
    function compactEmptyCommentBodies() {
        document.querySelectorAll('.comment-content > div:first-child:not(.img-container)').forEach(body => {
            const empty = !body.textContent.replace(/[\s\u00a0\u200b-\u200d\ufeff]/g, '') &&
                Array.from(body.children).every(child => child.tagName === 'BR');
            body.classList.toggle('jd-empty-comment-body', empty);
        });
    }
    updatePaginationUI();
    compactEmptyCommentBodies();
    updateTopTabs();
    setInterval(() => {
        extractSettings();
        updatePaginationUI();
        autoPlayGifs();
        expandImages();
        addImageActions();
        compactEmptyCommentBodies();
        updateTopTabs();
    }, 300);

})();
