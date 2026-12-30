// 놀다 사이트 설정 — GitHub 화면에서 이 파일만 고쳐도 사이트 전체에 반영됩니다(고친 뒤 빌드 필요).
export const SITE = {
  name: '놀다',
  tagline: '같이 놀고 바로 즐기는 웹 게임 플랫폼',
  nameEn: 'NOLDA',
  description:
    '놀다(NOLDA)는 파티·모임·술자리 게임을 한곳에 모은 웹 게임 플랫폼이에요. 단체 행사부터 친구 모임, 커플·가족, 혼자 있을 때까지 몇 명인지, 어떤 사이인지만 고르면 할 게임을 골라 주고 규칙과 진행, 벌칙까지 화면이 맡아요. 설치도 가입도 없이 바로 시작해요.',
  // 대표 주소. canonical·사이트맵·RSS·공유 이미지·구조화 데이터가 모두 이 주소를 씁니다.
  url: 'https://nolda.life',
  email: 'spaceblank0100@gmail.com',
  // 운영자 정보(푸터·약관·개인정보 처리방침에 표시)
  operator: {
    company: '주식회사 블랭크',
    ceo: '최시준',
    bizNo: '161-86-03494',
    address: '서울특별시 강남구 영동대로 602, 6층 제트71(삼성동)',
  },
  // 검색 엔진 소유 확인 값. 각 사이트에서 받은 <meta …> 태그를 통째로 붙여도 되고, content 값만 넣어도 됩니다.
  //   google 구글 서치 콘솔 / naver 네이버 서치어드바이저 / bing 빙 웹마스터 도구
  //   daum   다음 웹마스터도구에서 받은 '#DaumWebMasterTool:…' 줄(robots.txt 끝에 자동으로 붙습니다)
  verify: { google: 'NWQJefzbT08Lh-2iv7eAOfTjFTGQE_87Te41YRxnc4A', naver: '', bing: 'BB1935EA7E3DF89AE563A8741F8649C0', daum: '' },
  // IndexNow(네이버·빙 새 주소 알림) 확인 키 — 공개돼도 되는 값
  indexNowKey: 'f44d9cb232e1800d7837577fb7abfae0',
  // 정책 시행일
  policyDate: '2026년 12월 4일',
};
