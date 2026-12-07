-- Sample catalog for the Pokemon goods shop
-- images: generated with Google Flow (Nano Banana), served from public/products/<slug>.jpg
insert into public.categories (slug, name, description, sort_order) values
  ('plush', '인형', '폭신폭신 포켓몬 인형', 1),
  ('figure', '피규어', '책상 위의 작은 포켓몬', 2),
  ('card', '카드', '트레이딩 카드 & 수집품', 3),
  ('stationery', '문구', '노트, 펜, 스티커', 4),
  ('living', '리빙', '머그컵, 쿠션, 생활용품', 5),
  ('fashion', '패션잡화', '모자, 가방, 키링', 6);

insert into public.products (category_id, slug, name, description, pokemon_name, pokedex_no, price, stock, image_url)
select c.id, v.slug, v.name, v.description, v.pokemon_name, v.dex, v.price, v.stock,
       '/products/' || v.slug || '.jpg'
from (values
  ('plush', 'pikachu-plush-30', '피카츄 봉제인형 30cm', '말랑한 볼과 번개 꼬리까지 재현한 대표 인형. 안고 자기 딱 좋은 크기예요.', '피카츄', 25, 32000, 40),
  ('plush', 'eevee-plush-25', '이브이 봉제인형 25cm', '복슬복슬한 목털을 극세사로 표현했어요.', '이브이', 133, 29000, 25),
  ('plush', 'snorlax-plush-mega', '잠만보 대형 쿠션 인형 60cm', '등에 기대 쉬기 좋은 초대형 사이즈. 커버 분리 세탁 가능.', '잠만보', 143, 89000, 4),
  ('plush', 'jigglypuff-plush', '푸린 마이크 인형', '노래 부르는 푸린. 마이크 소품 포함.', '푸린', 39, 24000, 30),
  ('figure', 'charizard-figure', '리자몽 스테이추 피규어', '날개를 펼친 역동적인 포즈, 높이 18cm 레진 피규어.', '리자몽', 6, 129000, 6),
  ('figure', 'mewtwo-figure', '뮤츠 디오라마 피규어', '사이코키네시스 이펙트 파츠 포함 한정판.', '뮤츠', 150, 149000, 0),
  ('figure', 'gengar-figure-mini', '팬텀 미니 피규어', '손바닥만 한 귀여운 팬텀. 야광 도색.', '팬텀', 94, 19000, 50),
  ('card', 'booster-box-starter', '스타터 부스터 박스 (30팩)', '이상해씨·파이리·꼬부기 스타터 테마 확장팩 박스.', '파이리', 4, 120000, 12),
  ('card', 'card-sleeve-bulbasaur', '이상해씨 카드 슬리브 64매', '무광 처리로 반사 없는 카드 슬리브.', '이상해씨', 1, 9000, 80),
  ('card', 'binder-squirtle', '꼬부기 9포켓 바인더', '360장 수납, 지퍼 잠금형 바인더.', '꼬부기', 7, 27000, 20),
  ('stationery', 'pikachu-notebook', '피카츄 하드커버 노트', 'A5 도트 노트 160p, 금박 로고.', '피카츄', 25, 12000, 60),
  ('stationery', 'sticker-pack-gen1', '관동 151 스티커 팩', '1세대 포켓몬 151종 방수 스티커.', '뮤', 151, 8000, 100),
  ('living', 'psyduck-mug', '고라파덕 머그컵', '두통 오는 날에도 커피 한 잔. 350ml 세라믹.', '고라파덕', 54, 15000, 35),
  ('living', 'lapras-cushion', '라프라스 등쿠션', '파도 무늬 등쿠션, 45x45cm.', '라프라스', 131, 35000, 15),
  ('fashion', 'pikachu-cap', '피카츄 귀 볼캡', '입체 귀가 달린 볼캡, 사이즈 조절 가능.', '피카츄', 25, 39000, 3),
  ('fashion', 'lucario-keyring', '루카리오 아크릴 키링', '양면 인쇄 아크릴 키링.', '루카리오', 448, 7000, 70),
  ('fashion', 'dragonite-backpack', '망나뇽 백팩', '노트북 수납 가능한 데일리 백팩, 꼬리 키링 포함.', '망나뇽', 149, 68000, 9),
  ('living', 'sylveon-tumbler', '님피아 보온 텀블러', '리본 디자인 스테인리스 텀블러 500ml.', '님피아', 700, 28000, 22)
) as v(cat, slug, name, description, pokemon_name, dex, price, stock)
join public.categories c on c.slug = v.cat;
