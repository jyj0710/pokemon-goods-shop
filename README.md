# 포케마트 굿즈샵

포켓몬 굿즈 쇼핑몰 데모 — **Vite + React + TypeScript**, **Supabase**(DB/Auth), **Vercel** 배포.

## 기능
- 상품 목록: 카테고리 필터, 검색, 정렬(도감번호/가격/최신), 품절·재고 표시
- 회원가입 / 로그인 (Supabase Auth, 이메일+비밀번호)
- 장바구니 (DB 저장), 찜 목록
- 주문: `place_order()` RPC 하나로 재고 검증 → 주문 생성 → 재고 차감 → 장바구니 비우기를 트랜잭션 처리
- 주문내역, 상품 리뷰(별점 1~5)
- RLS: 상품은 공개 조회 / 장바구니·찜·주문은 본인만 / 상품 수정은 admin만

## 구성
| | |
|---|---|
| Supabase 프로젝트 | `pokemon-goods-shop` (`uizntmoqnvtlozrqgkqs`, ap-northeast-2) |
| Vercel 프로젝트 | `pokemon-goods-shop` |
| 스키마 | `supabase/migrations/20261207000000_init_shop_schema.sql` |
| 샘플 데이터 | `supabase/migrations/20261207000100_seed_catalog.sql` |

## DB 초기화
Supabase 대시보드 → SQL Editor에서 `supabase/migrations`의 두 파일을 **순서대로** 실행하세요.

관리자 지정 (가입 후):
```sql
update public.profiles set role = 'admin'
where id = (select id from auth.users where email = 'you@example.com');
```

## 로컬 실행
```bash
cp .env.example .env.local   # 값 채우기
npm install
npm run dev
```

## Auth 설정 메모
Supabase → Authentication → URL Configuration 에서 **Site URL**을 Vercel 배포 주소로 바꾸고
Redirect URLs에 추가해야 회원가입 인증 메일 링크가 배포 사이트로 돌아옵니다.
