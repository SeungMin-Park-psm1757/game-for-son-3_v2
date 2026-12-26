> 08c4344 당시 기준 (이후 확장은 이 문서 맨 아래 참조): 몰디브는 이제 사진/대사 순서가 아닌 본편과 동일한 자유 낚시 방식이다. 티켓 소유자는 네 지역을 바로 선택하고 20종을 낚아 여행 도감을 채운다. 기존 티켓·기록은 유지하며 본편 도감 49종은 그대로다. 상세: MALDIVES.md 상단.

# 낚시 게임 회화풍 화면 기준

기준 커밋은 41439b0이다. 독립된 정적 사이트이며 index.html이 src/main.js를 불러온다. 게임 진행, 난이도, 산수 보상, fishingGameData와 fishing.math 형식은 유지한다.

## 원화 선택

| 화면 | 기존 혼용 원인 | 적용 |
|---|---|---|
| 시작, 엔딩, 바깥 여백 | SVG 항구와 픽셀 확대 | 같은 노을 항구 그림을 비율 유지로 표시 |
| 민물, 연안, 먼바다, 보물섬 | cove-preview 시트에 없는 어종과 레벨이 harbor로 복귀 | 네 배경과 발판, 찌, 어종별 투명 원화 교체 |
| 도감, 조합, 상점 | DOM 이미지가 harbor 직접 요청 | 게임 장면과 동일한 PaintedArt 목록 |
| 접근, 입질, 포획 확대 | 지역별 프레임 분기 | 같은 어종 키 유지. 확대는 기존 희귀종·보스·이벤트 규칙 |
| 수족관, 돋보기 | 일부 어종과 장식만 새 시트 사용 | 어종, 장식, 수중 배경 교체. 기존 안전 영역과 성장 배율 유지 |
| 설정, 고정 메뉴 | 뒤쪽 장면과 CSS 배경 혼용 | 설정과 메뉴 글자 및 터치 구조 유지. 뒤쪽 원화와 보간 변경 |
| 이야기, 엔딩, 상점 | 구형 인물 | 인물별 초상화 교체 |

낚싯대 1~5, 6~10, 11~15, 16~20은 각각 char_lv1, char_lv6, char_lv11, char_lv16 의상을 사용한다. 수치 성장은 20단계를 유지한다. 기존 원화는 비교용으로 보존한다. 정상 로딩과 재시도 모두 assets/painted만 사용한다. 기존 브라우저의 캐시 갱신을 위해 진입점과 변경 모듈 및 스타일에 paint1 버전을 붙였다. 자체 서비스 워커는 없다.

## 확인

저장소 루트에서 npm test 실행. 별도 터미널에서 python -m http.server 4187 --bind 127.0.0.1 실행 후 npm run test:browser 실행. 별도 8796 로컬 서버에서 python -X utf8 tests/harbor_visual.py 실행. Chrome과 Playwright가 필요하다. 기존 assets/images 대상 감사만으로 현용 원화를 판정할 수 없다.

로컬 test-output/painted 아래 live는 당시 공개본, before는 로컬 기준, after는 수정본이다. check.py after는 격리된 기록으로 세 화면 크기를 촬영한다. compare.cjs는 같은 이름의 전후 화면을 나란히 놓는다. retry.py는 정상, 일시 실패, 연속 실패를 확인한다. 입질과 보상은 시각 비교를 위해 직접 지정했다. 기능 독립 검수와 사람의 미술 평가는 별도다.

## 실제 파일별 교체표

아래는 새로 제작한 원화다. 어종은 낚시, 수족관, 도감에서 해당 키를 공유한다.

| 식별자 | 적용 파일 |
|---|---|
| bg_aquarium | assets/painted/bg_aquarium.png |
| bg_coast | assets/painted/bg_coast.png |
| bg_freshwater | assets/painted/bg_freshwater.png |
| bg_sea | assets/painted/bg_sea.png |
| bg_treasure_island | assets/painted/bg_treasure_island.png |
| char_dad | assets/painted/char_dad.webp |
| char_jeongwoo | assets/painted/char_jeongwoo.webp |
| char_lv1 | assets/painted/char_lv1.webp |
| char_lv11 | assets/painted/char_lv11.webp |
| char_lv16 | assets/painted/char_lv16.webp |
| char_lv6 | assets/painted/char_lv6.webp |
| char_mom | assets/painted/char_mom.webp |
| char_seyeon | assets/painted/char_seyeon.webp |
| char_shopkeeper | assets/painted/char_shopkeeper.webp |
| decor_bubble_fountain | assets/painted/decor_bubble_fountain.webp |
| decor_coral_garden | assets/painted/decor_coral_garden.webp |
| decor_kelp_arch | assets/painted/decor_kelp_arch.webp |
| decor_moon_rocks | assets/painted/decor_moon_rocks.webp |
| decor_shell_bed | assets/painted/decor_shell_bed.webp |
| decor_treasure_castle | assets/painted/decor_treasure_castle.webp |
| fish_anchovy | assets/painted/fish_anchovy.webp |
| fish_bangeo | assets/painted/fish_bangeo.webp |
| fish_barracuda | assets/painted/fish_barracuda.webp |
| fish_black_porgy | assets/painted/fish_black_porgy.webp |
| fish_boonguh | assets/painted/fish_boonguh.webp |
| fish_carp | assets/painted/fish_carp.webp |
| fish_catfish | assets/painted/fish_catfish.webp |
| fish_chamdom | assets/painted/fish_chamdom.webp |
| fish_cheongsaechi | assets/painted/fish_cheongsaechi.webp |
| fish_cod | assets/painted/fish_cod.webp |
| fish_coelacanth | assets/painted/fish_coelacanth.webp |
| fish_flounder | assets/painted/fish_flounder.webp |
| fish_flying_fish | assets/painted/fish_flying_fish.webp |
| fish_galchi | assets/painted/fish_galchi.webp |
| fish_gamulchi | assets/painted/fish_gamulchi.webp |
| fish_giant_squid | assets/painted/fish_giant_squid.webp |
| fish_giant_trevally | assets/painted/fish_giant_trevally.webp |
| fish_gizzard_shad | assets/painted/fish_gizzard_shad.webp |
| fish_godeungeo | assets/painted/fish_godeungeo.webp |
| fish_golden_fish | assets/painted/fish_golden_fish.webp |
| fish_gwangeo | assets/painted/fish_gwangeo.webp |
| fish_hammerhead | assets/painted/fish_hammerhead.webp |
| fish_lionfish | assets/painted/fish_lionfish.webp |
| fish_loach | assets/painted/fish_loach.webp |
| fish_mahi_mahi | assets/painted/fish_mahi_mahi.webp |
| fish_mangdoong | assets/painted/fish_mangdoong.webp |
| fish_manta_ray | assets/painted/fish_manta_ray.webp |
| fish_monkfish | assets/painted/fish_monkfish.webp |
| fish_moon_carp | assets/painted/fish_moon_carp.webp |
| fish_moray_eel | assets/painted/fish_moray_eel.webp |
| fish_oarfish | assets/painted/fish_oarfish.webp |
| fish_parrotfish | assets/painted/fish_parrotfish.webp |
| fish_pirami | assets/painted/fish_pirami.webp |
| fish_pollack | assets/painted/fish_pollack.webp |
| fish_sailfish | assets/painted/fish_sailfish.webp |
| fish_salmon | assets/painted/fish_salmon.webp |
| fish_saury | assets/painted/fish_saury.webp |
| fish_sea_bass | assets/painted/fish_sea_bass.webp |
| fish_smelt | assets/painted/fish_smelt.webp |
| fish_spanish_mackerel | assets/painted/fish_spanish_mackerel.webp |
| fish_squid | assets/painted/fish_squid.webp |
| fish_ssogari | assets/painted/fish_ssogari.webp |
| fish_storm_tuna | assets/painted/fish_storm_tuna.webp |
| fish_striped_jewfish | assets/painted/fish_striped_jewfish.webp |
| fish_sunfish | assets/painted/fish_sunfish.webp |
| fish_tuna | assets/painted/fish_tuna.webp |
| fish_urock | assets/painted/fish_urock.webp |
| fish_webfoot_octopus | assets/painted/fish_webfoot_octopus.webp |
| fish_whale_shark | assets/painted/fish_whale_shark.webp |
| harbor | assets/painted/harbor.png |
| item_crown | assets/painted/item_crown.webp |
| item_pearl | assets/painted/item_pearl.webp |
| item_pirates_sword | assets/painted/item_pirates_sword.webp |
| item_shoe | assets/painted/item_shoe.webp |
| item_trash | assets/painted/item_trash.webp |
| item_treasure_map | assets/painted/item_treasure_map.webp |
| item_treasure | assets/painted/item_treasure.webp |
| lure | assets/painted/lure.webp |
| platform_boat | assets/painted/platform_boat.webp |
| platform_dock | assets/painted/platform_dock.webp |
| platform_pier | assets/painted/platform_pier.webp |
| platform_sandbar | assets/painted/platform_sandbar.webp |

## 본편 이후의 몰디브 여행

[네 장의 사진 설계와 대사](MALDIVES.md)는 `23e6263` 이후의 확장 기준이다. 본편 엔딩을 끝까지 본 뒤 첫 축하금 1,000G와 800G짜리 영구 왕복 티켓을 연결한다. 기존 세이브와 네 장은 유지한다. 구형 기록의 판정, 정식 어종·식생과 단계별 구현 여부는 연결 문서를 따른다.

## 물결 탐험대 · 자유낚시 확장 목표 (08c4344 이후)

- 기존 본편 49종과 티켓 즉시 네 구역 선택을 유지한다. 맹그로브 6종, 석호 7종, 산호초 8종, 먼바다 7종을 만나 총 28종을 모은다. 관찰 대상이 나타나면 줄을 거두고 화면을 꾹 눌러 관찰한다. 미루의 대화는 지도와 도감에서 선택해 다시 볼 수 있다.
- 같은 곳에서 이미 본 생물이 3회 이어지면 다음에는 빈 도감 칸을 채운다. 발견 기록 네 번마다 탐험 레벨을 하나씩 올려 10까지 키운다. 세 번마다 다른 바다 이벤트가 찾아오며 보너스는 반복 시 낮춘다. 낚시·관찰은 첫 레벨에서 기본 장비로도 가능해야 한다.
- 티켓 구매 뒤 상점에 영구 도구 4개를 추가한다. 구형 기록은 기존 발견 횟수를 성장에 반영하되 사진·대사·본편 기록과 잔액을 바꾸지 않는다. 수족관에서는 발견한 생물을 바다 창으로 관찰한다.
- 안경과 올리브 조끼, 양 갈래 머리와 빨간 리본, 군복 차림을 손그림으로 살린다. 여덟 낚시 배경에서 물과 캐스팅을 맞춘다. 360·390·412 세로에서 미루 전체 머리와 표정, 수면, 터치, 상점과 관찰 화면을 확인한다. 실제 기기와 주관적 재미는 별도 검토한다.
