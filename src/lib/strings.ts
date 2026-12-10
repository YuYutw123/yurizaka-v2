/**
 * 文字管理（UI 字串集中管理）
 * ===============================
 * 此檔案集中管理整個網站所有出現在畫面上的文字。
 * 修改文字時請在此統一修改，不要直接改各元件的字串。
 *
 * 分類說明：
 *   - site       全站共用名稱
 *   - nav        導覽列
 *   - footer     頁尾
 *   - auth       登入 / 登出 / 認證相關
 *   - settings   個人設定頁
 *   - bookmarks  我的收藏 / 書單頁
 *   - worklist   作品列表頁
 *   - booklist   公開書單分享頁
 *   - dashboard  後台管理
 *   - books      書籍卡片 / 評論區
 *   - posts      文章相關（密碼保護）
 *   - hero       Hero 設定區
 *   - notFound   404 頁面
 *   - common     通用按鈕 / 提示文字
 */

// ────────────────────────────────────────────────
// 全站名稱
// ────────────────────────────────────────────────
export const site = {
  name: "百合坂",
  nameRomaji: "YURIZAKA",
  tagline: "臺灣百合作品資訊整合平台",
  title: "百合坂 - 臺灣百合作品資訊整合平台",
  description: "百合坂（Yurizaka） 是致力於整理與推廣臺灣百合作品的非營利網站，成立於 2025 年。最初以 Google Sheet 形式對外公開資料，後逐步建置成目前的網站，期望能提供臺灣出版之正版百合作品更清晰且統一的資訊資源。",
} as const;

// ────────────────────────────────────────────────
// 導覽列（Navbar）
// ────────────────────────────────────────────────
export const nav = {
  // 導覽項目
  items: {
    home: "首頁",
    worklist: "作品列表",
    explore: "探索",
  },
  // 側邊選單標題（行動版）
  menuTitle: "Menu",
  // 使用者預設名稱（未取得名稱時）
  defaultUsername: "使用者",
  // 下拉選單
  profileMenu: "個人專區",
  // aria-label
  profileMenuLabel: "Profile Menu",
  toggleMenuLabel: "Toggle menu",
  closeMenuLabel: "關閉",
} as const;

// ────────────────────────────────────────────────
// 頁尾（Footer）
// ────────────────────────────────────────────────
export const footer = {
  about: "關於我們",
  sponsor: "贊助我們",
  privacy: "隱私政策",
  supplementForm: "作品補充表單",
  disclaimer: "服務條款",
  feedbackForm: "網站建議及問題回報",
  serviceDescription: "本網站以提供臺灣百合作品資訊為主要服務。",
  onlineCount: (n: number) => `在線人數：${n}`,
  viewCount: (n: number) => `網站瀏覽人次：${n}`,
  viewCountLoading: "網站瀏覽人次：…",
} as const;

// ────────────────────────────────────────────────
// 認證（Auth）
// ────────────────────────────────────────────────
export const auth = {
  login: "登入",
  logout: "登出",
  githubLogin: "使用 Github 登入",
  googleLogin: "使用 Google 登入",
  loginWithGoogle: "使用 Google 登入",
  googleLoginFailed: "Google 登入失敗",
  loginTitle: "登入",
  loggingIn: "登入中...",
  loginFailed: "登入失敗",
  logoutFailed: "登出失敗",
  adminOnly: "僅限管理員存取",
  adminOnlyDesc: "您沒有權限訪問此頁面，請使用管理員帳號登入。",
  backToHome: "返回首頁",
  loginWelcome: "歡迎登入百合坂，管理您的收藏與設定",
  callbackTitle: "登入中…",
  callbackDesc: "正在完成驗證。",
  backToLogin: "回登入頁",
  noSession: "沒有取得登入工作階段，請重新登入。",
  noDashboardPermission: "你沒有權限登入後台",
  missingCode: "缺少登入驗證碼，請重新登入。",
  pkceMissing: "登入逾時或已在其他分頁完成，請回到登入頁重新登入。",
} as const;

// ────────────────────────────────────────────────
// 個人設定（Settings）
// ────────────────────────────────────────────────
export const settings = {
  pageTitle: "個人設定",
  email: "電子信箱",
  emailCannotChange: "登入信箱無法修改",
  role: "角色身份",
  roles: {
    admin: "系統管理員",
    editor: "內容管理員",
    author: "專欄作者",
    viewer: "一般使用者",
  },
  displayName: "顯示名稱",
  displayNamePlaceholder: "請輸入你的暱稱",
  saving: "儲存中...",
  save: "儲存設定",
  saveSuccess: "個人設定已成功更新！",
  errors: {
    nameEmpty: "名稱不能為空",
    saveFailed: "儲存失敗",
    unknownError: "發生未知錯誤",
  },
} as const;

// ────────────────────────────────────────────────
// 我的收藏 / 書單（Bookmarks Page）
// ────────────────────────────────────────────────
export const bookmarks = {
  pageTitle: "我的收藏書籍",
  pageSubtitle: "管理收藏、備註與書單",
  backToBooks: "回到書籍頁面",
  exploreSearch: "探索搜尋",
  totalCount: (n: number) => `共 ${n} 本`,
  // 書單面板
  sidebarHeader: "書單",
  allBookmarks: "全部收藏",
  uncategorized: "未加入書單",
  addToList: "加入書單",
  noLists: "尚無書單，請先新增",
  createList: "新增書單",
  listNamePlaceholder: "書單名稱",
  create: "建立",
  creating: "…",
  cancel: "取消",
  deleteList: "刪除書單",
  editListName: "編輯書單名稱",
  deleteListConfirm: "刪除書單後，其中的書籍不會被移除收藏。確定刪除？",
  setPublic: "公開分享",
  setPrivate: "設為私人",
  copyLink: "複製連結",
  copyLinkSuccess: "分享連結已複製！",
  publicBadge: "公開分享",
  privateBadge: "僅自己可見",
  shareStatusTitle: (isPublic: boolean) => (isPublic ? "設為私人" : "設為公開分享"),
  copyShareLink: "複製分享連結",
  listDescription: "書單描述",
  addListDesc: "＋ 點此新增書單描述（可介紹這個書單的收錄標準或閱讀心得）",
  descPlaceholder: "描述這個書單的收錄標準或閱讀心得…",
  saving: "儲存中…",
  save: "儲存",
  // 書籍搜尋
  searchPlaceholder: "搜尋書名或作者…",
  searchResults: (n: number) => `${n} 筆結果`,
  searchNoResult: (query: string) => `找不到符合「${query}」的書籍。`,
  clearSearch: "清除搜尋",
  // 書籍資訊
  noBooks: {
    all: "目前還沒有收藏任何書籍。",
    list: "這個書單目前沒有書籍。",
  },
  exploreBooks: "探索書籍",
  author: (name: string) => `作者：${name}`,
  bookmarkedAt: (date: string) => `收藏於：${date}`,
  noCover: "無封面",
  manageList: "管理書單",
  addNote: "＋ 新增備註",
  notePlaceholder: "輸入備註…",
  noteCount: (n: number, max: number) => `${n} / ${max}`,
  noteTooLong: (n: number) => `心得最多 ${n} 個字`,
  // 移除收藏
  removeConfirm: "確定要將這本書移出收藏嗎？",
  removeBookmark: "移出收藏",
  removeFailed: "移除失敗",
  removeFromListsFirst: "這本書已經加入書單。請先將這本書從書單中移除，才能取消收藏！",
} as const;

// ────────────────────────────────────────────────
// 作品列表（Worklist）
// ────────────────────────────────────────────────
export const worklist = {
  searchPlaceholder: "搜尋書名、作者、出版社",
  // 表格欄位標題（列表模式）
  tableHeaders: {
    cover: "封面",
    title: "書名",
    titlePrefix: "書名 / 作者 / 出版社",
    searchButton: "搜尋",
    author: "作者",
    publisher: "出版社",
    publishDate: "出版日",
    rating: "分級",
    edition: "版本",
    bookmark: "收藏",
  },

  // Metadata & UI
  metaTitle: "作品列表",
  metaDesc: "瀏覽百合坂收錄的臺灣百合漫畫、輕小說等作品，支援依類型篩選、搜尋書名或作者，以及排序功能。",
  loadingPlaceholder: "跑跑跑...",
  // 書籍卡片
  unknownTitle: "未命名作品",
  authorPrefix: (name: string) => `作者：${name}`,
  authorUnknown: "作者資料未提供",
  publisherPrefix: (name: string) => `出版社：${name}`,
  publisherUnknown: "出版社資料未提供",
  publishDatePrefix: (date: string) => `出版日：${date}`,
  // 頁面文字
  pageTitle: "作品列表",
  pageDesc: "來看看這些讚讚ㄉ作品",
  noResults: "沒有符合搜尋條件的書籍。",
  emptyCategory: "這個分類目前沒有作品資料。",
  selectPrompt: "請點選上方分類以查看該分類的書籍資訊。",
  // 類型分頁
  bookCount: (n: number) => `${n} 本書`,
  scrollHint: "左右滑動",
  scrollHintMore: "選取更多分類",
  scrollTabsLabel: "分類滾動清單",
  tableScrollHint: "滑動表格以檢視更多欄位",
  // 視圖切換
  viewGrid: "Grid View",
  viewList: "List View",
} as const;

// ────────────────────────────────────────────────
// 公開書單分享頁（Shared Booklist）
// ────────────────────────────────────────────────
export const booklist = {
  backLink: "百合坂",
  listShareBadge: "書單分享",
  bookCount: (n: number) => `${n} 本書籍`,
  sectionLabel: "書單內容",
  viewList: "列表檢視",
  viewGrid: "格狀檢視",
  noBooks: "這個書單目前沒有書籍。",
  viewBook: "查看書籍 →",
  noCover: "無封面",
  footerBy: "由",
  footerService: "提供書單分享服務",
  notFound: "書單不存在 — 百合坂",
  metaTitle: (name: string) => `書單：${name}`,
  metaDesc: (length: number) => `${length} 本精選書籍`,
} as const;

// ────────────────────────────────────────────────
// 後台管理（Dashboard）
// ────────────────────────────────────────────────
export const dashboard = {
  // 概覽
  overviewTitle: "Dashboard",
  overviewDesc: "有什麼Bug或建議再跟我說zzZ",
  articleCount: "文章數",
  articleCountDesc: "已發布",
  draftCount: "草稿數",
  draftCountDesc: "待審核",
  userCount: "總註冊人數",
  userCountDesc: "不含已刪除帳號",
  onlineCount: "目前在線人數",
  onlineCountDesc: "即時，不含後台頁面",
  userGrowthTitle: "使用者增加趨勢",
  userGrowthDesc: "累計註冊人數，滑過資料點可看日期與人數",
  userGrowthRangeLabel: "時間範圍",
  userGrowthRanges: { week: "7 天", month: "1 個月", quarter: "3 個月", halfYear: "半年", year: "1 年" },
  userGrowthTotal: (n: number) => `累計 ${n} 人`,
  userGrowthAdded: (n: number, weekly: boolean) => `${weekly ? "該週" : "當日"}新增 ${n} 人`,
  quickNavTitle: "快速導覽",
  quickNavDesc: "點擊下方連結快速進入各管理功能",
  sidebar: {
    dashboardTitle: "Dashboard",
    myBookmarks: "我的收藏",
    personalSettings: "個人設定",
    articleManagement: "文章管理",
    bookManagement: "書籍管理",
    systemPages: "系統頁面",
    carouselManagement: "輪播管理",
    userManager: "使用者管理",
    logManager: "系統日誌",
    imageManager: "圖片管理",
    voteManager: "投票活動",
    closeMenuLabel: "關閉選單",
    expandLabel: "展開側邊欄",
    collapseLabel: "縮起側邊欄",
    openMenuLabel: "開啟選單",
    personalSettingsTitle: "個人設定",
  },

  // 投票活動管理 (Vote Manager)
  votes: {
    pageTitle: "投票活動",
    pageDesc: "建立與設定投票活動。活動會顯示在探索頁，使用者可在活動期間投票。",
    create: "新增活動",
    refresh: "重新整理",
    loadFailed: "載入失敗，請稍後再試。",
    empty: "目前沒有投票活動。",
    tableHeaders: {
      title: "活動名稱",
      status: "狀態",
      period: "活動期間（台灣時間）",
      voteLimit: "可選數量",
      bookTypes: "限制分類",
      voters: "投票人數",
      actions: "操作",
    },
    voteLimitValue: (n: number) => `${n} 本`,
    votersValue: (n: number) => `${n} 人`,
    view: "查看活動頁",
    edit: "編輯",
    delete: "刪除",
    formCreateTitle: "新增投票活動",
    formEditTitle: "編輯投票活動",
    fieldTitle: "活動名稱",
    fieldText: "活動說明",
    fieldTextHint: "顯示在活動頁的說明文字，可留空。",
    fieldVoteLimit: "每人最多可選幾本",
    fieldStart: "開始時間（台灣時間）",
    fieldEnd: "截止時間（台灣時間）",
    fieldTimeHint: "開始時間留空代表立即開始，截止時間留空代表不會自動結束。",
    save: "儲存",
    cancel: "取消",
    saveFailed: "儲存失敗，請稍後再試。",
    confirmDeleteTitle: "刪除投票活動",
    confirmDelete: (title: string) => `確定要刪除「${title}」嗎？`,
    confirmDeleteWithVotes: (title: string, voters: number) =>
      `「${title}」已經有 ${voters} 人投票。\n\n刪除活動會連同所有選票和留言一起刪除。之後可以從系統日誌還原這次刪除，選票和留言會一併恢復。確定要刪除嗎？`,
    fieldBookTypes: "可投票的書籍分類",
    fieldBookTypesHint: "只有屬於這些分類的作品可以被投票。不選代表不限分類。",
    fieldBookTypesPlaceholder: "不限分類",
    bookTypesAll: "不限",
    bookTypesCount: (n: number) => `${n} 個分類`,
    deleteFailed: "刪除失敗，請稍後再試。",
    manageNotes: "留言管理",
    notes: {
      title: (campaign: string) => `留言管理：${campaign}`,
      hint: "留言會在活動截止後匿名公開。移除會清除這則留言的內容，選票本身不受影響；誤移除可以從系統日誌還原。",
      count: (n: number) => `共 ${n} 則留言`,
      empty: "這個活動沒有留言。",
      loadFailed: "留言載入失敗，請稍後再試。",
      remove: "移除留言",
      confirmRemoveTitle: "移除留言",
      confirmRemove: (note: string) => `確定要移除這則留言嗎？\n\n「${note.length > 80 ? `${note.slice(0, 80)}…` : note}」`,
      removeFailed: "移除失敗，請稍後再試。",
      notFound: "找不到這則留言",
    },
    fieldPublic: "公開活動",
    fieldPublicHint: "關閉後活動只有管理員看得到：不會出現在探索頁，其他人無法開啟活動頁，也不能投票。",
    hidden: "不公開",
    errors: {
      title: "請輸入活動名稱",
      titleTooLong: (n: number) => `活動名稱最多 ${n} 個字`,
      textTooLong: (n: number) => `活動說明最多 ${n} 個字`,
      voteLimit: (max: number) => `可選數量必須是 1 到 ${max} 的整數`,
      time: "時間格式不正確",
      timeOrder: "截止時間必須晚於開始時間",
      notFound: "找不到這個投票活動",
      bookTypes: "書籍分類不正確",
    },
  },

  // 圖片管理 (Image Manager)
  images: {
    pageTitle: "圖片管理",
    pageDesc: (bucket: string) => `管理 Supabase Storage（${bucket}）中的所有圖片。刪除會永久移除檔案，無法還原。`,
    searchPlaceholder: "搜尋檔名或路徑…",
    filter: {
      all: "全部",
      used: "使用中",
      unused: "未使用",
    },
    summary: (count: number, size: string) => `共 ${count} 張・${size}`,
    selectedCount: (n: number) => `已選取 ${n} 張`,
    selectAllOnPage: "全選本頁",
    refresh: "重新整理",
    clearSelection: "取消選取",
    deleteSelected: "刪除選取",
    delete: "刪除",
    copyUrl: "複製網址",
    copied: "已複製圖片網址",
    openOriginal: "開啟原圖",
    unused: "未使用",
    usedBy: (n: number) => `使用中（${n}）`,
    usageType: {
      article: "文章",
      carousel: "輪播",
      book: "書籍",
    },
    untitled: "（未命名）",
    folderAll: "所有資料夾",
    folders: {
      articles: "文章 articles/",
      carousels: "輪播 carousels/",
      books: "書籍 books/",
      misc: "其他 misc/",
      posts: "舊版上傳 posts/",
    },
    usageLabel: (type: string, title: string) => `${type}「${title}」`,
    deletedUsage: "（已刪除）",
    moreUsageCount: (n: number) => `＋${n} 處`,
    ownerArticle: (title: string) => `所屬文章：${title}`,
    ownerArticleMissing: "所屬文章不存在（可能是未儲存的新文章）",
    empty: "沒有符合條件的圖片",
    loadFailed: "無法載入圖片清單",
    deleteFailed: "刪除失敗，請稍後再試",
    deleteSuccess: (n: number) => `已永久刪除 ${n} 張圖片`,
    confirmTitle: "永久刪除圖片",
    confirmDelete: (n: number) => `確定要永久刪除 ${n} 張圖片嗎？檔案會從 Storage 移除，無法還原。`,
    confirmInUse: (lines: string) => `以下圖片仍在使用中，刪除後這些頁面會出現破圖：\n\n${lines}\n\n確定仍要永久刪除嗎？`,
    moreUsages: (n: number) => `…以及另外 ${n} 處`,
  },

  // 使用者管理 (User Manager)
  users: {
    pageTitle: "使用者與內容管理",
    pageDesc: "管理使用者帳號，審核留言與公開書單。（留言功能先不開放ㄌ）",
    tabs: {
      users: "使用者列表",
      comments: "留言",
      booklists: "公開書單",
    },
    searchPlaceholder: "搜尋帳號或 Email...",
    tableHeaders: {
      account: "帳號 / Email",
      role: "身份",
      status: "狀態",
      comments: "留言數",
      booklists: "公開書單數",
      registerDate: "註冊時間",
      actions: "操作",
    },
    status: {
      suspended: "停權",
      normal: "正常",
    },
    actions: {
      suspend: "停權",
      unsuspend: "解除",
      delete: "刪除",
      deleteComment: "刪除留言",
      hide: "強制隱藏",
      opFailed: "操作失敗",
      delFailed: "刪除失敗",
    },
    confirm: {
      suspend: (status: boolean) => `確定要${status ? "解除" : ""}停權此使用者嗎？`,
      delete: "確定要刪除此使用者嗎？此操作將進行軟刪除。",
      deleteComment: "確定要刪除此違規留言嗎？",
      hideBooklist: "確定要將此公開書單強制設為私人嗎？",
      changeRole: (role: string) => `確定要將此使用者的權限變更為 ${role} 嗎？`,
    },
    sort: {
      dateDesc: "註冊時間 (新到舊)",
      dateAsc: "註冊時間 (舊到新)",
      nameAsc: "帳號名稱 (A-Z)",
      nameDesc: "帳號名稱 (Z-A)",
      commentDateDesc: "留言時間 (新到舊)",
      commentDateAsc: "留言時間 (舊到新)",
      booklistDateDesc: "建立時間 (新到舊)",
      booklistDateAsc: "建立時間 (舊到新)",
      booklistNameAsc: "書單名稱 (A-Z)",
      booklistNameDesc: "書單名稱 (Z-A)",
    },
    commentsHeaders: {
      author: "發布者",
      content: "留言內容",
      article: "出處文章 / 書籍",
      time: "時間",
      actions: "操作",
    },
    booklistsHeaders: {
      author: "建立者",
      name: "書單名稱",
      desc: "描述",
      time: "時間",
      actions: "操作",
    },
    unknownArticle: "未知文章",
    noDesc: "無描述",
    targetType: {
      book: "書籍",
      article: "文章",
    },
  },

  systemPage: {
    title: "系統頁面",
    desc: "管理「關於我們」、「隱私政策」、「服務條款」等固定頁面的內容。",
    about: "關於我們",
    aboutDesc: "網站介紹、與聯絡方式",
    privacy: "隱私政策",
    privacyDesc: "個人資料蒐集與使用說明",
    terms: "服務條款",
    termsDesc: "資訊準確性與責任範圍",
    statusPublished: "已發佈",
    statusDraft: "草稿",
    lastUpdatedPrefix: (date: string) => `最後更新：${date}`,
    notCreatedWarning: "⚠ 尚未建立（請先執行 SQL 初始化）",
    editContent: "編輯內容",
    addArticleWithSlug: (slug: string) => `+ 新增文章（設定 slug: ${slug}）`,
    preview: "預覽"
  },

  // 系統日誌 (Log Manager)
  logs: {
    pageTitle: "系統日誌",
    pageDesc: "檢視系統操作紀錄與執行資料還原。",
    noLogs: "無日誌紀錄",
    tableHeaders: {
      time: "時間",
      user: "使用者",
      action: "操作",
      target: "目標",
      targetId: "目標 ID",
      details: "詳情",
      actions: "操作",
    },
    unknownUser: "Unknown",
    rollback: "還原",
    rollingBack: "還原中...",
    detailsTitle: "日誌詳情",
    beforeData: "變更前 (Before Data)",
    afterData: "變更後 (After Data)",
    diffData: "差異比對 (Diff)",
    none: "無資料",
    confirmRollback: "確定要還原此操作嗎？這可能會覆寫當前的資料。",
    rollbackSuccess: "還原成功",
    rollbackFailed: "還原失敗",
  },

  // 書籍管理 (Book Manager)
  books: {
    pageTitle: "書籍管理",
    pageDesc: "管理所有書籍的資訊",
    searchPlaceholder: "搜尋書名、作者、出版社或 ISBN",
    search: "搜尋",
    filterTypePlaceholder: "篩選分類",
    filterTypeAll: "全部分類",
    addBook: "新增書籍",
    unknownTitle: "未知作品",
    noBooks: "目前找不到符合條件的作品。",
    edit: "編輯",
    deleting: "刪除中…",
    delete: "刪除",
    deleteFailed: "刪除失敗",
    viewBookPage: "查看書籍頁面",
    deleteConfirm: (title: string) => `確定刪除「${title}」？（這可能會導致使用者的收藏遺失！）`,
    sortLabel: "排序",
    fetchIsbn: "從 ISBN 取得資料",
    fetchIsbnLoading: "抓取中…",
    fetchIsbnFailed: "抓取失敗，請確認 ISBN 是否正確或手動輸入",
    fetchIsbnSuccess: "成功抓取書籍資訊！",
    isbnLabel: "ISBN (10 或 13 碼)",
    isbnPlaceholder: "例如: 978986xxxxxxx",
    titleLabel: "書名",
    titlePlaceholder: "輸入書名",
    authorLabel: "作者",
    authorPlaceholder: "輸入作者",
    publisherLabel: "出版社",
    publisherBookCount: (n: number) => `${n} 本`,
    publisherPlaceholder: "輸入出版社",
    publishDateLabel: "出版日期",
    publishDatePlaceholder: "YYYY-MM-DD",
    publishPlaceLabel: "出版地",
    publishPlacePlaceholder: "例如: 臺灣",
    languageLabel: "語言",
    languagePlaceholder: "例如: 繁體中文",
    editionLabel: "版本",
    editionPlaceholder: "例如: 初版、完結",
    bindingLabel: "裝訂",
    bindingPlaceholder: "例如: 平裝、精裝",
    ratingLabel: "分級",
    ratingPlaceholder: "例如: 普遍級、限制級",
    statusLabel: "狀態",
    statusPlaceholder: "選擇或自行輸入，例如：預計出版",
    statusPresets: ["預計出版"] as const,
    statusOptions: { published: "已出版", upcoming: "預定出版", draft: "草稿" },
    typeLabel: "類型",
    typeOptions: { novel: "小說", manga: "漫畫", doujin: "同人誌" },
    imageUrlLabel: "封面 URL",
    imageUrlPlaceholder: "https://...",
    uploadCover: "上傳封面",
    uploadingCover: "上傳中…",
    coverUploadFailed: "封面上傳失敗",
    coverTooLarge: "檔案過大（上限 10MB）",
    coverUploadHint: "支援 JPG、PNG、WebP、GIF，最大 10MB",
    descriptionLabel: "簡介",
    descriptionPlaceholder: "書籍簡介…",
    commentLabel: "備註",
    commentPlaceholder: "新增備註…",
    altTitlesLabel: "別名 (多個請用逗號分隔)",
    altTitlesPlaceholder: "原文名、翻譯名…",
    seriesName: "系列名稱",
    seriesInfo: "系列資訊",
    seriesNamePlaceholder: "例如：魔法少女小圓",
    seriesOrder: "備註",
    seriesOrderPlaceholder: "例如：特裝版、全一冊、上集...",
    bookRelations: "關聯書籍",
    addRelation: "新增關聯",
    relationType: "關聯類型",
    targetIsbn: "目標 ISBN",
    relationOptions: {
      related: "相關集數",
      spinoff: "外傳",
      same_author: "同作者",
      other: "其他",
    },
    sortOptions: {
      dateDesc: "最新出版",
      dateAsc: "最舊出版",
      titleAsc: "書名 A → Z",
      titleDesc: "書名 Z → A",
    },
    // 分類管理 (Category Management)
    categoriesTitle: "分類管理",
    booksList: "書籍列表",
    // 系列管理 (Series Management)
    seriesTab: "系列管理",
    seriesListTitle: "所有系列",
    seriesListHint: "點選系列可查看與調整其中的書籍；也可以從書籍的編輯頁輸入系列名稱自動歸類。",
    seriesCreateLabel: "新增系列",
    seriesCreatePlaceholder: "輸入系列名稱，例如：魔法少女小圓",
    seriesCreateButton: "新增",
    seriesSearchPlaceholder: "搜尋系列名稱",
    seriesStatSeries: "系列數",
    seriesStatGrouped: "已歸類書籍",
    seriesStatUngrouped: "未歸類書籍",
    seriesStatEmpty: "空系列",
    seriesStatLargest: "書最多的系列",
    seriesBookCount: (n: number) => `${n} 本`,
    noSeries: "還沒有任何系列。",
    seriesRename: "改名",
    seriesDelete: "刪除系列",
    seriesRenamePrompt: "新的系列名稱",
    seriesDeleteConfirm: (name: string, count: number) => `確定要刪除系列「${name}」嗎？其中的 ${count} 本書會保留，只是不再屬於任何系列。`,
    seriesInvalidName: "請輸入 1～100 字的系列名稱",
    seriesExists: "已經有同名的系列",
    seriesSaveFailed: "系列儲存失敗",
    seriesDeleteFailed: "系列刪除失敗",
    seriesLoadFailed: "系列載入失敗",
    seriesAddBookLabel: "加入書籍",
    seriesAddBookPlaceholder: "搜尋書名、作者或 ISBN，選取後加入此系列",
    seriesAddBookNothing: "找不到書籍",
    seriesBookCurrent: (name: string) => `目前：${name}`,
    seriesNoBooks: "這個系列還沒有書籍。",
    seriesRemoveBook: "移出系列",
    seriesBooksFailed: "書籍歸類失敗",
    seriesNameSuggest: "輸入時會列出已有的系列，選取即可歸入該系列；輸入新名稱則會建立新系列。",
    editCategory: "編輯分類",
    addCategory: "新增分類",
    categoryNameLabel: "分類標題",
    categoryNamePlaceholder: "例如：近期新作品、中文代理漫畫",
    categorySortLabel: "排序",
    categorySortPlaceholder: "請輸入排序順序（數字越小越前面）",
    categoryColumnsLabel: "欄位設定",
    categoryColumnKey: "欄位 Key",
    categoryColumnName: "顯示名稱",
    categoryColumnNamePlaceholder: "輸入顯示名稱",
    addCategoryColumn: "新增欄位",
    saveCategory: "儲存分類",
    cancel: "取消",
    categoryListAndSort: "分類列表與排序",
    categorySortHint: "拖曳滑桿可調整前台的顯示排序。",
    categorySavingSort: "排序儲存中...",
    noCategories: "目前無任何分類",
    categoryTableTitle: "標題",
    categoryTableSort: "順序",
    categoryTableLabels: "列標籤",
    categoryTableActions: "操作",
    deleteCategoryConfirm: (name: string) => `確定要刪除分類「${name}」嗎？此操作將解除所有書籍與該分類的關聯！`,
    categoryRequireTitle: "請輸入分類標題！",
    categorySaveFailed: "儲存分類失敗",
    categoryDeleteFailed: "刪除分類失敗",
    categoryUpdateSortFailed: "更新排序失敗",
    columns: {
      date: "出版日期",
      title: "書名",
      author: "作者",
      publisher: "出版社/平台",
      status: "狀態",
      comment: "備註",
      edition: "版本",
      type: "類型",
      order: "順序",
      listLabel: "列標籤",
      actions: "操作",
    },
    columnsDetailed: {
      date: "出版日期 (date)",
      title: "書名 (title)",
      author: "作者 (author)",
      publisher: "出版社/平台 (publisher)",
      status: "狀態 (status)",
      comment: "備註 (comment)",
      edition: "版本 (edition)",
      type: "類型 (type)",
    },
  },

  // 文章管理（Blog Manager）
  blog: {
    pageTitle: "文章",
    pageDesc: "管理所有文章",
    searchPlaceholder: "搜尋標題或摘要",
    search: "搜尋",
    sortLabel: "排序",
    statusLabel: "狀態",
    addArticle: "新增文章",
    editArticle: "編輯文章",
    editingPrefix: (title: string) => `正在編輯：${title}`,
    newArticleTitle: "新增文章",
    newArticleDesc: "建立新的 Blog 文章內容。",
    noArticles: "目前找不到符合條件的文章。",
    draft: "草稿",
    viewFront: "查看前台",
    edit: "編輯",
    deleting: "刪除中…",
    delete: "刪除",
    deleteFailed: "刪除失敗",
    deleteConfirm: (title: string) => `確定刪除「${title}」？`,
    tagsLabel: (tags: string) => `Tags: ${tags}`,
    tagsEmpty: "無",
    sortOptions: {
      dateDesc: "最新發佈",
      dateAsc: "最舊發佈",
      titleAsc: "標題 A → Z",
      titleDesc: "標題 Z → A",
    },
    statusOptions: {
      all: "全部",
      published: "已發佈",
      draft: "草稿",
    },
    columns: {
      title: "標題",
      category: "分類",
      status: "狀態",
      date: "發佈日期",
      actions: "操作",
    },
  },

  // 文章編輯器（Article Composer）
  composer: {
    basicInfo: "基本資訊",
    title: "標題",
    date: "日期",
    readTime: "閱讀時間",
    category: "分類",
    categoryPlaceholder: "選擇分類",
    type: "文章類型",
    typePlaceholder: "公告 / 專欄 / 筆記",
    tags: "標籤（逗點分隔）",
    thumbnail: "縮圖 URL",
    slugLabel: "Slug",
    slugPlaceholder: "lethal-company-mod",
    slugHint: "網址片段（僅限英數/連字號），留空則自動產生。",
    publishStatus: "發佈狀態",
    statusDraft: "草稿",
    statusPublished: "已發佈",
    passwordLabel: "文章密碼（選填，若設定則需輸入密碼才能閱讀）",
    passwordPlaceholder: "請輸入密碼或留空",
    contentSection: "內容設定",
    summary: "摘要",
    summaryPlaceholder: "介紹本文重點…",
    markdownContent: "Markdown 內容",
    showPreview: "顯示預覽",
    hidePreview: "隱藏預覽",
    saving: "儲存中…",
    save: "儲存文章",
    update: "更新文章",
    back: "返回列表",
    reset: "重設內容",
    saveFailed: "儲存失敗",
    updateFailed: "更新失敗",
    imageUploadFailed: "圖片上傳失敗",
    editorNotFound: "找不到編輯器輸入框",
    defaultContent: "## 文章內容",
    uploadingImage: "圖片上傳中…",
  },

  // 文章編輯頁下方的圖片管理
  articleImages: {
    title: "本文章使用的圖片",
    desc: "內文與縮圖用到的圖片，以及上傳到本文章資料夾但尚未使用的圖片。刪除會從 Storage 永久移除檔案。",
    upload: "上傳圖片",
    uploading: "上傳中…",
    refresh: "重新整理",
    empty: "本文章尚未使用任何圖片。可直接在內文貼上圖片，或按「上傳圖片」。",
    loadFailed: "無法載入本文章的圖片資料夾",
    badges: {
      content: "內文",
      thumbnail: "縮圖",
      unused: "未使用",
      external: "外部圖片",
      legacy: "舊路徑",
    },
    insert: "插入內文",
    setThumbnail: "設為縮圖",
    copyMarkdown: "複製 Markdown",
    copied: "已複製",
    delete: "刪除",
    confirmTitle: "永久刪除圖片",
    confirmDelete: "確定要永久刪除這張圖片嗎？檔案會從 Storage 移除，無法還原。",
    confirmDeleteUsed: "這張圖片正在本文章中使用，刪除後會同時從內文／縮圖移除引用（記得儲存文章）。確定要永久刪除嗎？",
    deleteFailed: "刪除失敗，請稍後再試",
    unsavedHint: "內文已變更，儲存文章後才會生效",
  },

  // 輪播管理（Carousel Manager）
  carousel: {
    pageTitle: "Carousel",
    pageDesc: "管理首頁輪播圖內容。",
    totalCount: (n: number) => `共 ${n} 筆輪播`,
    reorderSaving: "排序儲存中...",
    addCarousel: "新增輪播",
    noCarousels: "目前尚無輪播內容。",
    noLink: "(無連結)",
    edit: "編輯",
    openLink: "開啟連結",
    deleting: "刪除中...",
    delete: "刪除",
    deleteFailed: "刪除失敗",
    deleteConfirm: (title: string) => `確定刪除「${title}」？`,
    reorderFailed: "排序儲存失敗",
    close: "關閉",
    dragSortLabel: (title: string) => `拖曳排序 ${title}`,
    editCarousel: "編輯輪播",
    editingPrefix: (title: string) => `正在編輯：${title}`,
    newCarouselTitle: "新增輪播",
    newCarouselDesc: "建立新的 Carousel 圖片。",
    previewLabel: (title: string) => `放大預覽 ${title}`,
  },

  // 輪播編輯器（Carousel Composer）
  carouselComposer: {
    basicInfo: "基本資訊",
    title: "標題",
    link: "連結",
    linkPlaceholder: "/posts/xxx 或 https://...",
    imageUrl: "圖片 URL",
    uploadDrag: "拖曳圖片到此或點擊上傳",
    uploading: "上傳中...",
    uploadHint: "支援 JPG/PNG/WebP，最大 10MB",
    imageTooLarge: "圖片檔案過大（上限 10MB）",
    imageUploadFailed: "圖片上傳失敗",
    assetId: "圖片 Asset ID（選填）",
    tags: "標籤（逗點分隔）",
    saving: "儲存中...",
    save: "儲存輪播",
    update: "更新輪播",
    back: "返回列表",
    saveFailed: "儲存失敗",
    updateFailed: "更新失敗",
  },
} as const;

// ────────────────────────────────────────────────
// Hero 設定（Hero Settings）
// ────────────────────────────────────────────────
export const heroSettings = {
  sectionTitle: "首頁 Hero 設定",
  sectionDesc: "更新首頁 Hero 圖片網址，留空將使用預設圖片。",
  imageUrl: "圖片 URL",
  imagePlaceholder: "https://example.com/hero.jpg",
  previewAlt: "首頁 Hero 預覽",
  usingFallback: "使用預設圖",
  previewSource: (url: string) => `預覽來源：${url}`,
  saving: "儲存中...",
  save: "儲存變更",
  reset: "恢復目前設定",
  saveSuccess: "Hero 圖片已更新",
  saveFailed: "更新失敗，請稍後再試",
} as const;

// ────────────────────────────────────────────────
// 書籍相關（Books）
// ────────────────────────────────────────────────
export const books = {
  // 收藏按鈕
  bookmark: "加入收藏",
  unbookmark: "取消收藏",
  bookmarkFailed: "收藏失敗",
  bookmarkLoginRequired: "請先登入以收藏此書籍！",
  bookmarkOpFailed: "操作失敗，請稍後再試。",
  selectFolder: "選擇收藏夾",
  selectFolderSubtitle: "選擇要收錄這本書的收藏夾：",
  bookmarkedSuccess: "已加入收藏",
  createNewFolder: "新增收藏夾",
  folderNamePlaceholder: "輸入收藏夾名稱…",
  createAndAdd: "建立並加入",
  noListsYet: "尚無收藏夾，可直接在下方建立",
  seriesViewCover: "僅封面",
  seriesViewCard: "詳細資訊",
  bookmarkWithFolders: (n: number) => `加入收藏（${n} 個收藏夾）`,
  manageFolders: "已收藏・管理收藏夾",
  removeBookmarkHint: "請先取消勾選所有收藏夾，才能取消收藏",
  noCover: "無封面",
  descriptionTitle: "作品簡介",
  commentTitle: "備註",
  status:"狀態",

  // 書籍頁面
  bookNotFound: "書籍不存在",
  unknownTitle: "未知書名",
  unnamedBook: "未命名作品",
  metaTitle: (title: string, author?: string | null) => (author ? `${title}（${author}）` : title),
  metaDesc: (title: string, parts: string[], excerpt?: string) =>
    [parts.length > 0 ? `${title}。${parts.join("　")}。` : `${title}。`, excerpt || "百合坂百合作品資訊。"].join(""),
  coverAlt: (title: string) => `${title} 封面`,
  author: "作者",
  publisher: "出版社",
  publishDate: "出版日",
  publishPlace: "出版地",
  edition: "版本",
  binding: "裝訂",
  rating: "分級",
  seriesName: "系列",
  bookRelations: "相關書籍",
  relationTypes: {
    related: "相關集數",
    spinoff: "外傳",
    same_author: "同作者",
    other: "其他",
  },
  relatedLinks: "相關連結",
  recommendCount: (n: number) => `${n} 人推薦！`,
  unknownData: "—",
  siteName: "百合坂",
  aliasPrefix: "別名",

  // 評論區
  ratings: {
    sectionTitle: "讀者評論區",
    countSuffix: "則",
    sortLabel: "排序方式：",
    sortOptions: {
      newest: "最新發表",
      oldest: "最舊發表",
      recommended: "推薦優先",
    },
    recommend: "推薦作品",
    notRecommend: "不推薦作品",
    commentPlaceholder: "分享您對這部作品的看法吧...",
    cancel: "取消",
    submitting: "傳送中...",
    update: "更新",
    submit: "送出",
    loginPrompt: "請先登入以發表書籍推薦與評論。",
    goLogin: "前往登入",
    noReviews: "目前還沒有讀者留下評論，快來成為第一個推薦的人吧！",
    myReview: "我的評論",
    editReview: "編輯評論",
    deleteReview: "刪除評論",
    deleteConfirm: "確定要刪除您的推薦與評論嗎？",
    moreOptions: "更多選項",
    saveSuccess: "您的推薦與留言已成功更新！",
    submitSuccess: "感謝您的推薦與留言！",
    deleteSuccess: "您的推薦與評論已成功刪除！",
    saveFailed: "儲存失敗",
    deleteFailed: "刪除失敗",
    unknownError: "發生未知錯誤",
  },
} as const;

// ────────────────────────────────────────────────
// 文章（Posts）
// ────────────────────────────────────────────────
export const posts = {
  // 密碼保護
  passwordProtected: "文章已加密",
  passwordPlaceholder: "請輸入文章密碼",
  unlocking: "解鎖中...",
  unlock: "解鎖文章",
  passwordHint: "此文章已加密，請輸入密碼以閱讀內容。",
  passwordWrong: "密碼錯誤，請再試一次。",
  unlockFailed: "解鎖失敗，請稍後再試。",
  // 更新日期
  updatedAt: (date: string) => `更新於${date}`,
  // 頁面字串
  recommendedBooks: "隨機推薦",
  viewMore: "查看更多",
  defaultType: "Blog",
  // 文章留言
  comments: {
    title: "留言",
    editing: "編輯您的留言",
    placeholder: "分享你的想法...",
    cancel: "取消",
    submit: "送出留言",
    update: "更新",
    loginRequired: "需要登入才能留言。",
    goLogin: "前往登入",
    loading: "載入中...",
    empty: "目前沒有留言。",
    mine: "我的留言",
    moreOptions: "更多選項",
    edit: "編輯留言",
    delete: "刪除留言",
    deleteConfirm: "確定要刪除您的留言嗎？",
    loadFailed: "留言載入失敗",
    submitFailed: "送出留言失敗",
    updateFailed: "更新留言失敗",
    deleteFailed: "刪除留言失敗",
  },
} as const;

// ────────────────────────────────────────────────
// 系統頁（SystemPage：首頁 breadcrumb 等）
// ────────────────────────────────────────────────
export const systemPage = {
  breadcrumbHome: "首頁",
  breadcrumbLabel: "Breadcrumb",
  updatedAt: (dateStr: string) => `更新於 ${dateStr}`,
  aboutTitle: "關於我們",
  aboutDesc: "百合坂（Yurizaka）是致力於整理與推廣臺灣百合作品的非營利網站，成立於 2025 年。",
  privacyTitle: "隱私政策",
  privacyDesc: "百合坂網站的隱私政策，說明我們如何蒐集、使用與保護您的個人資料。",
  termsTitle: "服務條款",
  termsDesc: "百合坂網站服務條款，說明本站提供資訊的性質與使用限制。",
} as const;

// ────────────────────────────────────────────────
// 首頁動態（HomeShowcase / FeedToolbar）
// ────────────────────────────────────────────────
export const homeFeed = {
  sectionTitle: "最新",
  defaultCategory: "站內更新",
  untitledArticle: "未命名文章",
  defaultBookMeta: "隨機推薦",
  defaultBookDesc: "百合作品推薦條目",
  untitledBook: "未命名作品",
  newBooksTitle: "近期新作品",
  moreBooks: "看更多作品",
  seeMore: "查看更多",
  loadFailed: "無法載入內容，請稍後再試",
  empty: "目前沒有內容",
  // 首頁動態區塊；category 需與 articles.type 的值一致
  sections: [
    { category: "資訊", title: "資訊" },
    { category: "公告", title: "公告" },
    { category: "徵稿", title: "徵稿" },
  ],
} as const;

// ────────────────────────────────────────────────
// 18+ 警告 (Age Verification)
// ────────────────────────────────────────────────
export const ageVerification = {
  title: "成年內容警示",
  descPrefix: "本網站可能包含限制級內容，僅適合",
  descHighlight: " 18 歲以上 ",
  descSuffix: "人士瀏覽。",
  descSub: "請您務必確認已達到當地法律規定的成年年齡。",
  confirm: "我已滿 18 歲，確認進入",
  cancel: "我還未成年，離開",
  hint: "點擊「確認進入」即代表您同意本網站的相關條款與規定。",
  cancelAlert: "很抱歉，本網站部分內容可能不適合未成年人觀看。",
} as const;

// ────────────────────────────────────────────────
// 404 頁面
// ────────────────────────────────────────────────
export const notFound = {
  statusCode: "404",
  heading: "列車は必ず次の駅へでは舞台は？ \nあなたたちは？",
  body: "私たちはもう",
  backButton: "死んでるよ",
} as const;

// ────────────────────────────────────────────────
// SEO（頁面標題與描述，站名由 layout 的 title.template 加上）
// ────────────────────────────────────────────────
export const seo = {
  searchTitle: (query: string) => `「${query}」的搜尋結果`,
  booklistSearchTitle: (query: string) => `「${query}」相關書單`,
  dashboardTitle: "後台管理",
  settingsTitle: "個人設定",
  loginTitle: "登入",
  loginCallbackTitle: "登入中",
  protectedPostDesc: "這篇文章受密碼保護，請輸入密碼後閱讀。",
} as const;

// ────────────────────────────────────────────────
// 通用（Common UI）
// ────────────────────────────────────────────────
export const common = {
  loading: "載入中...",
  saving: "儲存中...",
  save: "儲存",
  cancel: "取消",
  delete: "刪除",
  edit: "編輯",
  close: "關閉",
  confirm: "確認",
  back: "返回",
  search: "搜尋",
  noData: "目前沒有資料。",
  noCover: "無封面",
  dialogAlertTitle: "系統提示",
  dialogConfirmTitle: "確認提示",
  pagination: {
    range: (from: number, to: number, total: number) => `第 ${from}–${to} 筆，共 ${total} 筆`,
    perPage: "每頁",
    perPageSuffix: "筆",
    navLabel: "分頁",
  },
  runningStages: ["跑...", "跑跑...", "跑跑跑..."],
} as const;

// ────────────────────────────────────────────────
// 探索頁面（Explore Page）
// ────────────────────────────────────────────────
export const explore = {
  metaTitle: "探索",
  metaDesc: "探索其他讀者的公開書單與最新評論",
  pageTitle: "探索",
  pageDesc: "看看其他人推薦ㄉ作品",
  publicLists: "公開書單",
  listsCount: (n: number) => `${n} 個書單`,
  noLists: "目前還沒有公開書單",
  latestComments: "最新評論",
  commentsCount: (n: number) => `最近 ${n} 筆`,
  noComments: "目前還沒有評論",
  tabSearch: "搜尋",
  anonymous: "匿名",
  booksUnit: "本",
  defaultReader: "讀者",
  moreBooklists: "顯示更多書單",
  searchPlaceholder: "搜尋文章、書籍、活動等資訊...",
  clearSearch: "清除搜尋",
  searchResultsTitle: "搜尋結果",
  searchEmpty: "沒有找到符合的資訊。",
  tabAll: "全部",
  tabBooks: "書籍",
  tabArticles: "文章",
  tabEvents: "活動",
  booksCount: (n: number) => `書籍 (${n})`,
  articlesCount: (n: number) => `文章 (${n})`,
  eventsCount: (n: number) => `活動 (${n})`,
  totalResults: (n: number) => `共 ${n} 筆`,
  unknownBook: "未知作品",
  authorPrefix: (author: string) => `作者：${author}`,
  publisherPrefix: (publisher: string) => `出版社：${publisher}`,
  unknownArticle: "未命名文章",
  defaultEvent: "活動",
  unknownEvent: "未命名活動",
  emptyList: "空書單",
  moreInfo: "查看詳情",
} as const;

// ────────────────────────────────────────────────
// 投票活動（Votes）
// ────────────────────────────────────────────────
export const votes = {
  metaDesc: "參加百合坂的投票活動，選出你心目中的作品。",
  sectionTitle: "投票活動",
  campaignsCount: (n: number) => `${n} 個活動`,
  untitled: "未命名投票活動",
  backToExplore: "回到探索",
  hiddenNotice: "這個活動目前不公開，只有管理員看得到。",
  status: {
    upcoming: "即將開始",
    open: "進行中",
    ended: "已結束",
  },
  period: (start: string, end: string) => `${start} ～ ${end}`,
  periodFrom: (start: string) => `${start} 開始`,
  periodUntil: (end: string) => `至 ${end} 截止`,
  periodUnset: "未設定活動時間",
  voterCount: (n: number) => `${n} 人已投票`,
  limitRule: (n: number) => `每人最多可選 ${n} 本`,
  bookTypesRule: (names: string) => `只能投以下分類的作品：${names}`,
  rulesTitle: "活動說明",
  noModifyRule: "每人只能投一次，送出後無法修改。",
  resultsAfterEnd: "投票結果將在活動截止後公開。",
  notesPublicRule: "每本作品可以寫一段留言（選填），截止後會匿名公開在投票結果中。",
  // 投票區
  ballotTitle: "投下你的一票",
  searchPlaceholder: "搜尋書名、作者、出版社或 ISBN",
  searchHint: "輸入關鍵字搜尋站內收錄的作品。",
  searchOrPickHint: "輸入關鍵字搜尋，或點選上方的分類瀏覽作品。",
  typeFilterLabel: "書籍分類",
  listCount: (shown: number, total: number) => `顯示 ${shown} / ${total} 本`,
  loadMore: "載入更多",
  searching: "搜尋中...",
  searchEmpty: "找不到符合的作品。",
  searchFailed: "搜尋失敗，請稍後再試。",
  add: "加入選票",
  added: "已加入",
  remove: "移出選票",
  selectedTitle: "我的選票",
  selectedCount: (n: number, limit: number) => `已選 ${n} / ${limit} 本`,
  selectedEmpty: "還沒有選擇任何作品。",
  noteLabel: (title: string) => `《${title}》的留言`,
  notePlaceholder: "留言（選填，截止後匿名公開）",
  noteCount: (n: number, max: number) => `${n} / ${max}`,
  limitReached: (n: number) => `最多只能選 ${n} 本，請先移出一本再加入。`,
  submit: "送出選票",
  confirmTitle: "確認送出選票",
  confirmMessage: (n: number) => `確定要送出這 ${n} 本作品嗎？送出後無法修改，留言會在截止後匿名公開。`,
  submitFailed: "送出失敗，請稍後再試。",
  // 狀態提示
  loginPrompt: "登入後即可參加投票。",
  loginButton: "登入",
  suspended: "帳號已被停權，無法參加投票。",
  upcomingNotice: (start: string) => `投票將於 ${start} 開始。`,
  endedNotice: "投票已截止。",
  // 已投出的選票
  myBallotTitle: "你投出的選票",
  votedAt: (time: string) => `投票時間：${time}`,
  // 結果
  resultsTitle: "投票結果",
  liveResultsTitle: "目前投票狀況",
  liveResultsAdminNotice: "進行中的投票狀況只有管理員看得到，一般使用者要等活動截止後才能看到結果。",
  resultsEmpty: "這個活動沒有人投票。",
  voteCount: (n: number) => `${n} 票`,
  seriesLabel: (name: string) => (name.endsWith("系列") ? name : `${name}系列`),
  seriesTotal: (n: number) => `${n} 人投過`,
  seriesWorksButton: (n: number) => `查看系列作品（${n}）`,
  seriesWorksTitle: (name: string) => `${name.endsWith("系列") ? name : `${name}系列`}作品`,
  seriesWorksHint: (n: number) => `共 ${n} 部作品得票`,
  seriesWorksNote: "只列出這次投票中有得到票的作品，系列中沒有人投的作品不會顯示。",
  rank: (n: number) => `第 ${n} 名`,
  notesCount: (n: number) => `${n} 則留言`,
  moreNotes: (n: number) => (n === 1 ? "查看完整留言" : `查看全部 ${n} 則留言`),
  notesModalTitle: (n: number) => `全部留言（${n} 則）`,
  viewList: "列表檢視",
  viewGrid: "格狀檢視",
  unknownBook: "已不存在的作品",
  unknownAuthor: "作者資料未提供",
  // API
  api: {
    notFound: "找不到這個投票活動",
    notStarted: "投票尚未開始",
    ended: "投票已截止",
    alreadyVoted: "你已經投過票了，送出後無法修改",
    invalidSelection: "選票內容不正確",
    overLimit: (n: number) => `最多只能選 ${n} 本`,
    noteTooLong: (n: number) => `留言最多 ${n} 個字`,
    bookUnavailable: "選擇的作品不存在、已下架，或不在這個活動可投票的分類內",
  },
} as const;

// ────────────────────────────────────────────────
// 公開書單總覽（Public Booklists Page）
// ────────────────────────────────────────────────
export const publicBooklists = {
  metaTitle: "所有公開書單",
  metaDesc: "探索由其他讀者建立的公開書單，尋找更多百合作品。",
  pageTitle: "公開書單",
  pageDesc: "探索由讀者們建立的精選書單",
  searchPlaceholder: "搜尋書單名稱或描述...",
  sortDateDesc: "最新建立",
  sortDateAsc: "最舊建立",
  sortAlphaAsc: "名稱 A-Z",
  sortAlphaDesc: "名稱 Z-A",
  noResults: "找不到符合條件的書單",
  bookCount: (n: number) => `${n} 本`,
} as const;


// ────────────────────────────────────────────────
// API 回應訊息（API Routes）
// ────────────────────────────────────────────────
export const apiErrors = {
  internal: "伺服器發生錯誤，請稍後再試",
  unauthorized: "請先登入",
  forbidden: "沒有權限執行此操作",
  notFound: "找不到資料",
  accountSuspended: "帳號已被停權",
  invalidCredentials: "帳號或密碼錯誤",
  invalidAccessToken: "登入憑證無效",
  invalidFormData: "表單資料格式錯誤",
  invalidRole: "無效的角色",
  roleNotFound: "找不到此角色",
  usernameRequired: "請輸入使用者名稱",
  logIdRequired: "缺少紀錄 ID",
  missingField: (field: string) => `缺少必要欄位：${field}`,
  invalidUserPayload: "請提供 is_suspended 或 role",
  invalidSuspendedValue: "is_suspended 必須為布林值",
  articleNotFound: "找不到文章",
  bookNotFound: "找不到作品",
  bookmarkNotFound: "找不到收藏",
  isbnExists: "此 ISBN 已存在於資料庫",
  bookmarkInLists: "此作品仍在書單中，請先從書單移除",
  onlyImages: "僅支援 JPG、PNG、WebP、GIF 圖片",
  fileTooLarge: "檔案過大（上限 10MB）",
  cannotModifyOtherAdmins: "不能對其他管理員進行操作",
  cannotSuspendSelf: "不能停權自己",
  cannotPromoteToAdmin: "不能將其他使用者升級為管理員",
  cannotChangeOwnRole: "不能修改自己的權限",
  cannotDeleteSelf: "不能刪除自己",
  duplicateComment: "您已在此文章留下過留言",
  booklistNameRequired: "書單名稱為必填",
  booklistUnavailable: "此書單不存在或尚未公開",
  loggedOut: "已登出",
  deleted: "刪除成功",
  invalidImagePaths: "請提供要刪除的圖片路徑",
  storageRollbackUnsupported: "已從 Storage 刪除的檔案無法還原",
} as const;

// API 回傳資料中使用的預設顯示文字
export const apiFallbacks = {
  user: "使用者",
  you: "你",
  reader: "讀者",
  unknownArticle: "未知文章",
  unknownBook: "未知書籍",
  ratingOnly: "(僅評分，無評論文字)",
} as const;

// ────────────────────────────────────────────────
// 猜作品測驗（quiz.yurizaka.com）
// ────────────────────────────────────────────────
export const quiz = {
  title: "猜百合作品",
  heroTitle: "我來猜你心中的百合作品",
  heroDesc: "在心裡想一部臺灣出版的百合作品，回答幾個問題，看看百合坂能不能猜中。",
  start: "開始測驗",
  restart: "再玩一次",
  backToSite: "回到百合坂",
  loading: "思考中…",
  loadFailed: "無法載入題目，請稍後再試",
  retry: "重試",
  progress: (asked: number, max: number) => `第 ${asked + 1} 題／最多 ${max} 題`,
  answers: {
    yes: "是",
    probably: "可能是",
    unknown: "不知道",
    probablyNot: "可能不是",
    no: "不是",
  },
  questions: {
    type: (name: string) => `這是「${name}」類型的作品嗎？`,
    publisher: (name: string) => `這部作品是由「${name}」出版的嗎？`,
    tag: (name: string) => `這部作品有「${name}」這個標籤嗎？`,
    author: (name: string) => `這部作品的作者是「${name}」嗎？`,
    year: (year: string) => `這部作品是 ${year} 年（含）以後在台灣出版（或上映）的嗎？`,
    originalYear: (year: string) => `這部作品的原作是 ${year} 年（含）以後首刊的嗎？`,
    platform: (name: string) => `這部動畫是在「${name}」平台觀看的嗎？`,
    agent: (name: string) => `這部動畫是由「${name}」代理的嗎？`,
    series: "這部作品是系列作（有多集）嗎？",
  },
  guess: {
    title: "你想的是這部作品嗎？",
    byAuthor: (author: string) => `作者：${author}`,
    byPublisher: (publisher: string) => `出版社：${publisher}`,
    correct: "猜對了！",
    wrong: "不是這本",
    viewBook: "查看作品資訊",
  },
  win: {
    title: "太棒了，我猜中了！",
    desc: "想知道更多這部作品的資訊，可以到百合坂查看。",
  },
  giveup: {
    title: "我認輸了…",
    desc: "這部作品可能還沒收錄在百合坂。歡迎透過作品補充表單告訴我們，或再玩一次。",
  },
  metaDescription: "在心裡想一部臺灣出版的百合作品，回答幾個問題，看看百合坂能不能猜中它。",
} as const;
