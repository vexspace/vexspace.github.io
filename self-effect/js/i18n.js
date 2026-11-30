// 화면 언어(한국어/영어). 의존성 없음.
// - 화면 글자: index.html의 data-i18n / data-i18n-html / data-i18n-attr 를 applyDom()이 채운다. 스크립트에서는 t('키', {변수}).
// - 포스터 안의 기본 글자: util.js의 L(ko, en)과 formatData가 getLang()을 본다.
// - 새 문구를 넣을 때는 ko와 en에 같은 키로 함께 넣는다. en에 없으면 ko가 나온다.

export const LANGS = [
  { id: 'ko', label: '한국어' },
  { id: 'en', label: 'English' },
];

const DICT = {
  ko: {
    'page.title': 'SelfEffect — 사진 한 장으로 직접 만드는 무빙포스터',
    'page.desc': '사진 한 장만 올리면 무빙포스터 영상을 직접 만들 수 있어요. 웨딩 식전영상에 바로 쓸 수 있습니다.',
    'brand.sub': '사진 한 장으로 직접 만드는 무빙포스터',
    'lang.label': '언어 선택',

    'drop.title': '웨딩 사진을 끌어다 놓거나 클릭하세요',
    'drop.sub': '여러 컷 스타일은 컷마다 다른 사진을 넣을 수 있어요 · JPG / PNG / WEBP',
    'play': '재생',
    'scrub': '재생 위치',
    'photo.alt': '올린 사진',
    'photo.hint': '사진에서 <b>얼굴(중심)</b>을 클릭하면 그 부분이 화면에 잘 나오도록 맞춰요.',
    'photo.change': '다른 사진으로 바꾸기',
    'toast.maxPhotos': '이 스타일에는 사진을 {n}장까지 넣을 수 있어요. 앞의 사진부터 사용했어요',
    'photo.change.short': '바꾸기',
    'photo.remove': '빼기',
    'photo.fallback': '비워 두면 사진 1이 들어가요',
    'photo.add': '사진 넣기',
    'photo.slot': '사진 {n}',
    'quality': '화질',
    'btn.export': '영상 만들기',

    's.photo': '사진',
    's.style': '스타일',
    'slide.prev': '이전 스타일',
    'slide.next': '다음 스타일',
    'cats.label': '스타일 분류',
    's.text': '글자',
    's.text.sub': '이 스타일에 나오는 글자',
    'text.hint': '화면에 나오는 순서대로예요. 고친 칸은 금색으로 표시되고 ↺ 로 되돌릴 수 있어요. 칸을 비우면 그 글자는 숨겨져요.',
    'text.reset': '모두 기본값으로 되돌리기',
    'text.aria': '글자: {orig}',
    'text.undo': '기본값으로 되돌리기',
    'text.none': '이 스타일에는 고칠 수 있는 글자가 없어요.',

    's.detail': '세부 설정',
    'ratio': '화면 비율',
    'ratio.screen': '식장 스크린',
    'ratio.mobile': '모바일',
    'ratio.feed': '피드',
    'length': '영상 길이',
    'sec': '{n}초',
    'fadeout': '마지막에 천천히 어두워지기',
    'filter': '색감',
    'filter.auto': '스타일 기본',
    'filter.none': '원본',
    'filter.soft': '화사하게',
    'filter.dream': '몽환적으로',
    'filter.fade': '필름 페이드',
    'filter.sepia': '세피아',
    'filter.warm': '따뜻하게',
    'filter.cool': '시원하게',
    'filter.vintage': '빈티지',
    'filter.mono': '흑백',
    'motion': '움직임',
    'motion.calm': '잔잔하게',
    'motion.normal': '보통',
    'motion.dynamic': '역동적으로',
    'color': '글자 색',
    'color.auto': '기본',
    'color.auto.title': '스타일 기본색',
    'color.white': '화이트',
    'color.ivory': '아이보리',
    'color.gold': '샴페인 골드',
    'color.blush': '블러시',
    'color.black': '블랙',
    'color.custom': '직접 선택',
    'music': '배경 음악',
    'optional': '선택',
    'music.pick': '음악 파일 선택',
    'music.none': '없음',
    'music.clear': '음악 제거',
    'music.hint': '영상 길이에 맞춰 반복되고, 끝에서 자연스럽게 줄어들어요. 저작권이 있는 음원은 사용에 주의하세요.',

    'footer.terms': '이용약관',
    'footer.privacy': '개인정보 처리방침',
    'footer.contact': '문의',
    'link.terms': 'terms.html',
    'link.privacy': 'privacy.html',

    'modal.making.title': '영상을 만드는 중이에요',
    'modal.making.desc': '실제 재생 속도로 녹화돼요. 완료될 때까지 이 탭을 닫거나 다른 탭으로 이동하지 마세요.',
    'modal.convert.title': 'MP4로 변환하는 중이에요',
    'modal.convert.desc': '식장 재생기에서도 잘 나오도록 H.264 MP4로 변환하고 있어요.',
    'modal.convert.wait': '잠시만 기다려 주세요…',
    'modal.done.title': '영상이 완성됐어요 🎉',
    'modal.cancel': '취소',
    'modal.redownload': '다시 다운로드',
    'modal.close': '닫기',
    'note.mp4': 'H.264 MP4 · 30fps — 대부분의 식장 재생기/USB에서 재생돼요.',
    'note.convertFail': 'MP4 변환에 실패해 원본({ext})으로 저장했어요. ({msg})',
    'note.savedMp4': 'MP4로 저장했어요.',
    'note.savedWebm': 'WEBM으로 저장했어요. 식장 제출용은 MP4 변환이 필요할 수 있어요.',

    'consent.title': '영상을 만들기 전에 확인해 주세요',
    'consent.desc': '한 번 동의하면 이 브라우저에서는 다시 묻지 않아요.',
    'consent.all': '전체 동의',
    'consent.age': '<em>[필수]</em> 만 14세 이상입니다',
    'consent.privacy': '<em>[필수]</em> <a href="privacy.html" target="_blank" rel="noopener">개인정보 처리방침</a>에 동의합니다',
    'consent.ok': '동의하고 영상 만들기',

    'quota': '오늘 남은 무료 횟수 {n} / {limit}',
    'quota.out': '오늘 무료 횟수({limit}번)를 모두 썼어요. 내일 다시 만들 수 있어요',
    'toast.notImage': '이미지 파일을 선택해 주세요',
    'toast.heic': '{name}: HEIC 사진은 JPG로 변환 후 올려 주세요',
    'toast.loadFail': '{name}: 불러올 수 없는 파일이에요',
    'toast.needPhoto': '사진을 먼저 추가해 주세요',
    'toast.canceled': '영상 만들기를 취소했어요',
    'toast.exportErr': '영상 생성 중 오류가 발생했어요',
    'toast.stayTab': '녹화 중에는 이 탭을 계속 보고 있어야 해요!',
    'err.convert': '변환 실패',
    'err.noRecorder': '이 브라우저는 영상 녹화를 지원하지 않아요. 최신 Chrome / Edge / Safari 를 사용해 주세요.',
    'err.record': '녹화 중 오류가 발생했어요',

    'cat.all': '전체',
    'cat.elegant': '우아한',
    'cat.modern': '모던',
    'cat.film': '필름·레트로',
    'cat.unique': '유니크',
  },

  en: {
    'page.title': 'SelfEffect — Make your own moving poster from a single photo',
    'page.desc': 'Upload one photo and make a moving-poster video yourself. Ready for wedding pre-ceremony screens.',
    'brand.sub': 'Make your own moving poster from one photo',
    'lang.label': 'Choose language',

    'drop.title': 'Drag a photo here, or click to choose',
    'drop.sub': 'Multi-frame styles can take a different photo per frame · JPG / PNG / WEBP',
    'play': 'Play',
    'scrub': 'Playback position',
    'photo.alt': 'Uploaded photo',
    'photo.hint': 'Click the <b>face (focal point)</b> in the photo to keep it well framed.',
    'photo.change': 'Use a different photo',
    'toast.maxPhotos': 'This style takes up to {n} photo(s). The first ones were used.',
    'photo.change.short': 'Change',
    'photo.remove': 'Remove',
    'photo.fallback': 'Left empty, Photo 1 is used',
    'photo.add': 'Add photo',
    'photo.slot': 'Photo {n}',
    'quality': 'Quality',
    'btn.export': 'Make video',

    's.photo': 'Photo',
    's.style': 'Style',
    'slide.prev': 'Previous styles',
    'slide.next': 'More styles',
    'cats.label': 'Style categories',
    's.text': 'Text',
    's.text.sub': 'Text shown in this style',
    'text.hint': 'Listed in order of appearance. Edited fields are highlighted in gold; use ↺ to undo. Clear a field to hide that text.',
    'text.reset': 'Reset all to default',
    'text.aria': 'Text: {orig}',
    'text.undo': 'Reset to default',
    'text.none': 'This style has no editable text.',

    's.detail': 'Settings',
    'ratio': 'Aspect ratio',
    'ratio.screen': 'Venue screen',
    'ratio.mobile': 'Mobile',
    'ratio.feed': 'Feed',
    'length': 'Video length',
    'sec': '{n}s',
    'fadeout': 'Fade to black at the end',
    'filter': 'Color tone',
    'filter.auto': 'Style default',
    'filter.none': 'Original',
    'filter.soft': 'Bright',
    'filter.dream': 'Dreamy',
    'filter.fade': 'Film fade',
    'filter.sepia': 'Sepia',
    'filter.warm': 'Warm',
    'filter.cool': 'Cool',
    'filter.vintage': 'Vintage',
    'filter.mono': 'Black & white',
    'motion': 'Motion',
    'motion.calm': 'Subtle',
    'motion.normal': 'Normal',
    'motion.dynamic': 'Dynamic',
    'color': 'Text color',
    'color.auto': 'Default',
    'color.auto.title': 'Style default color',
    'color.white': 'White',
    'color.ivory': 'Ivory',
    'color.gold': 'Champagne gold',
    'color.blush': 'Blush',
    'color.black': 'Black',
    'color.custom': 'Custom',
    'music': 'Background music',
    'optional': 'optional',
    'music.pick': 'Choose music file',
    'music.none': 'None',
    'music.clear': 'Remove music',
    'music.hint': 'Loops to fit the video length and fades out at the end. Be careful with copyrighted music.',

    'footer.terms': 'Terms of Service',
    'footer.privacy': 'Privacy Policy',
    'footer.contact': 'Contact',
    'link.terms': 'terms-en.html',
    'link.privacy': 'privacy-en.html',

    'modal.making.title': 'Making your video',
    'modal.making.desc': 'It records in real time. Please keep this tab open and in front until it finishes.',
    'modal.convert.title': 'Converting to MP4',
    'modal.convert.desc': 'Converting to H.264 MP4 so it plays well on venue players.',
    'modal.convert.wait': 'Please wait…',
    'modal.done.title': 'Your video is ready 🎉',
    'modal.cancel': 'Cancel',
    'modal.redownload': 'Download again',
    'modal.close': 'Close',
    'note.mp4': 'H.264 MP4 · 30fps — plays on most venue players and USB drives.',
    'note.convertFail': 'MP4 conversion failed, so the original ({ext}) was saved instead. ({msg})',
    'note.savedMp4': 'Saved as MP4.',
    'note.savedWebm': 'Saved as WEBM. You may need to convert it to MP4 for venue playback.',

    'consent.title': 'Before making your video',
    'consent.desc': "Once you agree, we won't ask again in this browser.",
    'consent.all': 'Agree to all',
    'consent.age': '<em>[Required]</em> I am 14 years of age or older',
    'consent.privacy': '<em>[Required]</em> I agree to the <a href="privacy-en.html" target="_blank" rel="noopener">Privacy Policy</a>',
    'consent.ok': 'Agree and make video',

    'quota': 'Free videos left today: {n} / {limit}',
    'quota.out': "You've used all {limit} free videos for today. You can make more tomorrow.",
    'toast.notImage': 'Please choose an image file',
    'toast.heic': '{name}: Please convert HEIC photos to JPG first',
    'toast.loadFail': '{name}: This file could not be loaded',
    'toast.needPhoto': 'Please add a photo first',
    'toast.canceled': 'Video creation canceled',
    'toast.exportErr': 'Something went wrong while making the video',
    'toast.stayTab': 'Keep this tab in front while recording!',
    'err.convert': 'Conversion failed',
    'err.noRecorder': 'This browser does not support video recording. Please use the latest Chrome, Edge or Safari.',
    'err.record': 'An error occurred while recording',

    'cat.all': 'All',
    'cat.elegant': 'Elegant',
    'cat.modern': 'Modern',
    'cat.film': 'Film · Retro',
    'cat.unique': 'Unique',
  },
};

// 스타일 이름·설명의 영어 표기. 한국어는 각 스타일 객체의 name/desc를 그대로 쓴다.
// 스타일을 추가하면 여기에도 [이름, 설명]을 넣는다(없으면 한국어가 나온다).
const TPL_EN = {
  classic: ['Classic', 'Serif type · gentle zoom'],
  whiteline: ['White Line', 'Thin frame · serif capitals'],
  signature: ['Signature', 'Handwritten signature · bright tone'],
  arch: ['Arch', 'Arched window · cream paper · olive branch'],
  romantic: ['Romantic', 'Falling petals · sparkle · calligraphy'],
  botanical: ['Botanical', 'Deep green · oval frame · growing wreath'],
  invitation: ['Invitation', 'Ivory card · monogram · neat serif'],
  orbit: ['Orbit', 'Round photo · rotating circular type'],
  nightsky: ['Night Sky', 'Starlight · crescent moon · gold type'],
  modern: ['Modern', 'Black & white · big type · minimal'],
  gallery: ['Gallery', 'Exhibition poster · wide margins · sans serif'],
  magazine: ['Magazine', 'Cover · masthead · barcode'],
  editorial: ['Editorial', 'Fashion spread · italic serif · 3 columns'],
  calendar: ['Calendar', 'Month calendar · beating heart'],
  split: ['Color Block', 'Terracotta split · big numbers'],
  marquee: ['Marquee', 'Scrolling ticker · bold type'],
  sunset: ['Sunset', 'Sunset gradient · soft serif'],
  film: ['Cinema', 'Letterbox · film grain · movie title'],
  movie: ['Movie Poster', 'Film poster · credits · laurels'],
  polaroid: ['Polaroid', 'Instant photo · handwriting · masking tape'],
  filmstrip: ['Film Strip', '35mm film, 3 frames · typewriter font'],
  photobooth: ['Photo Booth', '2×2 photo booth frame'],
  vinyl: ['LP Album', 'Spinning record · track list'],
  vhs: ['Camcorder', 'REC · timecode · date stamp'],
  ticket: ['Ticket', 'Admission ticket · perforation · barcode'],
  newspaper: ['Front Page', 'Extra edition · headline · B&W press photo'],
  postcard: ['Airmail', 'Air postcard · stamp · postmark'],
  scrap: ['Scrapbook', 'Journal decor · tape · handwriting'],
  hanji: ['Hanji', 'Vertical writing · red seal · traditional Korean wedding'],
  deco: ['Art Deco', 'Black & gold · 1920s Gatsby'],
};

let lang = 'ko';
export const getLang = () => lang;
export function setLang(l) { lang = DICT[l] ? l : 'ko'; return lang; }
/** 저장된 선택이 없을 때: 브라우저 언어가 한국어면 한국어, 아니면 영어 */
export function detectLang() {
  return (typeof navigator !== 'undefined' && (navigator.language || '').toLowerCase().startsWith('ko')) ? 'ko' : 'en';
}

export function t(key, vars) {
  let s = DICT[lang][key] ?? DICT.ko[key] ?? key;
  if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
  return s;
}
export const tplName = (tpl) => (lang === 'en' && TPL_EN[tpl.id]?.[0]) || tpl.name;
export const tplDesc = (tpl) => (lang === 'en' && TPL_EN[tpl.id]?.[1]) || tpl.desc;

/** 문서의 data-i18n(글자) / data-i18n-html(HTML) / data-i18n-attr("속성:키;속성:키") 를 지금 언어로 채운다 */
export function applyDom(root = document) {
  root.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  root.querySelectorAll('[data-i18n-html]').forEach((el) => { el.innerHTML = t(el.dataset.i18nHtml); });
  root.querySelectorAll('[data-i18n-attr]').forEach((el) => {
    el.dataset.i18nAttr.split(';').forEach((pair) => {
      const [attr, key] = pair.split(':');
      if (attr && key) el.setAttribute(attr.trim(), t(key.trim()));
    });
  });
  document.documentElement.lang = lang;
  document.title = t('page.title');
}
