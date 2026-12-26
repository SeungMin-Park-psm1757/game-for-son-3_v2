// 일반 보스는 지역별 SSR 순서로 돌아온다. 세 번째 만남 뒤에는 기존처럼 대사를 쉬어 간다.
const jeongwoo = text => ({ speaker: '정우', portrait: 'char_jeongwoo', text });
const seyeon = text => ({ speaker: '세연', portrait: 'char_seyeon', text });
const boss = (speaker, portrait, text) => ({ speaker, portrait, text });

export const BOSS_STORIES = {
    1: [
        [
            boss('마왕 가물치', 'fish_gamulchi', '쉿. 내 비밀 기지를 어떻게 찾았지?'),
            jeongwoo('풀잎이 한 장만 거꾸로 움직였거든!'),
            boss('마왕 가물치', 'fish_gamulchi', '앗, 꼬리가 삐져나왔구나.')
        ],
        [
            jeongwoo('오늘은 꼬리까지 잘 숨겼네!'),
            boss('마왕 가물치', 'fish_gamulchi', '그런데 왜 내 코앞에서 웃는 거지?'),
            jeongwoo('방금 네가 먼저 말했잖아!')
        ],
        [
            boss('마왕 가물치', 'fish_gamulchi', '이번엔 네가 숨어 봐. 하나, 둘…'),
            jeongwoo('잠깐! 내 안경에 햇빛이 반짝이잖아!'),
            boss('마왕 가물치', 'fish_gamulchi', '찾았다! 우리 둘 다 숨기는 영 꽝이네.')
        ]
    ],
    2: [
        [
            boss('농어', 'fish_sea_bass', '여왕님이 잃어버린 분홍빛을 찾고 있어.'),
            jeongwoo('저기 물결 아래 반짝이는 건 뭘까?'),
            boss('농어', 'fish_sea_bass', '따라가 볼게. 너는 부두에서 기다려!')
        ],
        [
            boss('여왕 참돔', 'fish_chamdom', '내 분홍빛을 찾았다면서?'),
            jeongwoo('지금도 반짝여요. 여왕님 비늘에서요!'),
            boss('여왕 참돔', 'fish_chamdom', '어머, 거울만 닦으면 됐구나.')
        ],
        [
            boss('농어', 'fish_sea_bass', '여왕님이 이번엔 은빛을 찾으래.'),
            jeongwoo('너도 몸을 살짝 돌려 볼래?'),
            boss('농어', 'fish_sea_bass', '반짝! 어라? 이번엔 나였어?')
        ]
    ],
    3: [
        [
            boss('돗돔', 'fish_striped_jewfish', '먼바다에 별을 싣고 다니는 친구가 있어.'),
            jeongwoo('하늘이 아니라 바다에 별이 있어?'),
            boss('돗돔', 'fish_striped_jewfish', '그래. 저기 푸른 바다를 잘 봐.')
        ],
        [
            jeongwoo('저기 길쭉한 게 별을 가리키는 화살표야?'),
            boss('청새치', 'fish_cheongsaechi', '이건 내 주둥이야. 방향은 맞았어!'),
            jeongwoo('저쪽에 하얀 점들이 반짝여!')
        ],
        [
            boss('고래상어', 'fish_whale_shark', '안녕! 하얀 별을 보러 왔니?'),
            jeongwoo('네 등에 별이 가득해! 여기서 볼게.'),
            boss('고래상어', 'fish_whale_shark', '고마워. 내가 천천히 지나갈게.')
        ]
    ],
    4: [
        [
            boss('황금 물고기', 'fish_golden_fish', '보물섬에서 가장 긴 보물은 뭘까?'),
            jeongwoo('길고 긴 금목걸이?'),
            boss('황금 물고기', 'fish_golden_fish', '힌트 하나! 그 보물은 헤엄을 쳐.')
        ],
        [
            jeongwoo('너도 헤엄치는 보물을 알아?'),
            boss('실러캔스', 'fish_coelacanth', '저 은빛 꼬리 좀 봐. 머리는 저 멀리 있어.'),
            jeongwoo('앗, 저쪽에 빨간 왕관도 보여!')
        ],
        [
            boss('용왕 산갈치', 'fish_oarfish', '내 꼬리에서 여기까지 오느라 수고했구나!'),
            jeongwoo('보물섬에서 가장 긴 보물은 용왕님이군요!'),
            boss('용왕 산갈치', 'fish_oarfish', '정답! 인사도 길게 하마. 안녀어어엉!')
        ]
    ]
};

// 첫 만남은 한 번만, 한 사람이 한 줄씩 주고받는다.
export const FIRST_CATCH_STORIES = {
    // 민물
    fish_pirami: [
        jeongwoo('물에 햇빛이 번쩍했어. 또 저기!'),
        seyeon('피라미가 몸을 돌릴 때마다 반짝이네.')
    ],
    fish_loach: [
        seyeon('어? 진흙에 수염이 났어!'),
        jeongwoo('미꾸라지가 얼굴만 빼꼼 내민 거야.')
    ],
    fish_smelt: [
        jeongwoo('유리로 만든 물고기 같아.'),
        seyeon('빙어야. 저 조그만 지느러미도 보여?')
    ],
    fish_boonguh: [
        seyeon('오빠, 붕어빵이 헤엄쳐!'),
        jeongwoo('진짜 붕어네. 팥은 어디 두고 왔지?')
    ],
    fish_catfish: [
        jeongwoo('메기 수염이 바닥을 쓱쓱 훑어.'),
        seyeon('어두워도 밥을 찾아내는 수염이구나!')
    ],
    fish_ssogari: [
        seyeon('저기 돌에 표범 무늬가 생겼어.'),
        jeongwoo('쏘가리야! 돌 사이에 숨으니 감쪽같네.')
    ],
    fish_carp: [
        jeongwoo('잉어가 폭포를 오르면 용이 된다는 옛날이야기 알아?'),
        seyeon('응! 수염은 벌써 용을 닮았네.')
    ],
    fish_gamulchi: [
        seyeon('길쭉한 가물치가 풀 사이로 쏙 들어갔어!'),
        jeongwoo('눈을 감고 열까지 셀게. 꼭꼭 숨어라!')
    ],

    // 연안
    fish_anchovy: [
        seyeon('은색 비가 옆으로 내려!'),
        jeongwoo('멸치 떼야. 같이 방향을 바꿨어!')
    ],
    fish_mangdoong: [
        jeongwoo('망둥어 눈이 머리 꼭대기에 있네.'),
        seyeon('나도 저렇게 위를 볼래. 이마에 안경 좀 빌려줘!')
    ],
    fish_gizzard_shad: [
        seyeon('전어 옆구리에 까만 점이 콕!'),
        jeongwoo('세연이 손가락도 벌써 그 점을 콕 짚었네.')
    ],
    fish_webfoot_octopus: [
        jeongwoo('주꾸미 팔을 세는데 자꾸 꼬여!'),
        seyeon('네 개씩 나눠 세자. 오빠는 왼쪽!')
    ],
    fish_urock: [
        seyeon('저 바위가 방금 움직인 것 같아.'),
        jeongwoo('바위 틈에 우럭이 숨어 있었네!')
    ],
    fish_flounder: [
        jeongwoo('모래 위로 눈 두 개가 볼록 나왔어.'),
        seyeon('도다리야! 이불을 코까지 덮은 나 같지?')
    ],
    fish_black_porgy: [
        seyeon('감성돔 등 좀 봐. 뾰족뾰족해!'),
        jeongwoo('은빛 갑옷을 입은 기사님 같아.')
    ],
    fish_gwangeo: [
        seyeon('모래가 넓적하게 들썩이더니 사라졌어!'),
        jeongwoo('광어가 휙 떠났네. 모래에 자국이 남았어.')
    ],
    fish_sea_bass: [
        jeongwoo('농어가 입을 쩍 벌렸어!'),
        seyeon('하아암… 나한테 하품이 옮았나 봐.')
    ],
    fish_chamdom: [
        seyeon('참돔이 노을을 입고 왔어!'),
        jeongwoo('분홍빛 사이에 파란 점도 보이네.')
    ],

    // 먼바다
    fish_saury: [
        jeongwoo('꽁치가 입술을 쭉 내밀었어.'),
        seyeon('내가 따라 해 볼게. 이만큼?')
    ],
    fish_godeungeo: [
        seyeon('파도가 고등어 등에 올라탔어!'),
        jeongwoo('진짜 물결이랑 등 무늬가 똑 닮았네.')
    ],
    fish_squid: [
        jeongwoo('오징어 다리 중에 두 개가 유난히 길어.'),
        seyeon('저 두 개로 멀리 있는 먹이도 쏙 잡겠네!')
    ],
    fish_spanish_mackerel: [
        seyeon('고등어인 줄 알았는데 몸이 더 길어.'),
        jeongwoo('삼치야! 저 작은 점들이 줄지어 있지?')
    ],
    fish_pollack: [
        jeongwoo('명태를 얼리면 동태가 된대.'),
        seyeon('그럼 나는 추우니까 꽁꽁 세연이야!')
    ],
    fish_salmon: [
        seyeon('연어는 바다에 나갔다가 태어난 강으로 돌아온대.'),
        jeongwoo('어디서부터 우리 집 냄새가 날까?')
    ],
    fish_galchi: [
        jeongwoo('갈치가 은색 리본처럼 길게 빛나!'),
        seyeon('선물 상자에 저런 리본을 그려 넣자.')
    ],
    fish_cod: [
        seyeon('대구가 커다란 입으로 노래를 부르나 봐!'),
        jeongwoo('어쩐지 물속에서 뻐끔뻐끔 소리가 나더라.')
    ],
    fish_monkfish: [
        jeongwoo('세연아, 나 말고도 낚시하는 친구가 있어!'),
        seyeon('아귀구나! 입 위에 막대가 살랑살랑해.')
    ],
    fish_bangeo: [
        seyeon('오빠, 공격의 반대말은?'),
        jeongwoo('방어! 어라, 저기 진짜 대방어다!')
    ],
    fish_tuna: [
        jeongwoo('참치 꼬리가 초승달처럼 휘었어.'),
        seyeon('초승달이 저렇게 빠르면 밤도 금방 가겠네!')
    ],
    fish_sunfish: [
        seyeon('개복치 꼬리는 어디 숨었지?'),
        jeongwoo('위아래 지느러미를 흔들면서 잘도 가네!')
    ],
    fish_striped_jewfish: [
        jeongwoo('커다란 돗돔이 깊은 물에서 나왔어.'),
        seyeon('저 아래는 얼마나 어두울까?')
    ],
    fish_cheongsaechi: [
        seyeon('저기 파란 색연필이 움직여!'),
        jeongwoo('청새치 주둥이네. 물에 선을 긋는 것 같아.')
    ],
    fish_whale_shark: [
        jeongwoo('큰 그림자가 지나가. 하얀 점이 가득해!'),
        seyeon('고래상어야. 배에서 조용히 바라보자.')
    ],

    // 보물섬
    fish_flying_fish: [
        seyeon('새가 물속으로 쏙 들어갔어!'),
        jeongwoo('날치야. 지느러미를 펴고 물 위를 날았네.')
    ],
    fish_lionfish: [
        jeongwoo('쏠배감펭이 줄무늬 부채를 폈어!'),
        seyeon('뾰족한 가시가 있으니 멀리서 보자.')
    ],
    fish_parrotfish: [
        seyeon('오빠, 물속에도 앵무새가 살아?'),
        jeongwoo('앵무고기야. 입이 꼭 부리 같지?')
    ],
    fish_moray_eel: [
        jeongwoo('곰치가 바위 틈에서 입을 벌렸다 닫아.'),
        seyeon('안녕, 곰치야! 나는 손으로 인사할게.')
    ],
    fish_barracuda: [
        seyeon('반짝이는 은빛 화살이 휙 지나갔어!'),
        jeongwoo('바라쿠다야. 길쭉한 턱이 보였어?')
    ],
    fish_mahi_mahi: [
        jeongwoo('만새기 이마에서 꼬리까지 무슨 색이 보여?'),
        seyeon('파랑, 초록, 노랑! 내 물감이 다 필요하겠어.')
    ],
    fish_giant_trevally: [
        seyeon('자이언트 트레발리! 이름도 몸집도 참 크다.'),
        jeongwoo('휴, 이름을 다 부르기도 전에 가 버렸어!')
    ],
    fish_sailfish: [
        jeongwoo('저기 돛이 있는데 배가 없어!'),
        seyeon('돛새치가 등지느러미를 활짝 폈어.')
    ],
    fish_hammerhead: [
        seyeon('귀상어 눈이 양쪽 끝에 하나씩 있어.'),
        jeongwoo('내 안경으로는 한쪽도 안 닿겠다!')
    ],
    fish_manta_ray: [
        jeongwoo('바닷속에 커다란 날개가 움직여!'),
        seyeon('쥐가오리야. 날개 끝까지 보이게 멀리서 보자.')
    ],
    fish_giant_squid: [
        seyeon('대왕오징어를 그리려면 종이가 모자라!'),
        jeongwoo('내 종이를 이어 붙이자. 긴 팔부터 그려 봐!')
    ],
    fish_golden_fish: [
        jeongwoo('황금 물고기야! 소원을 하나만 빌 수 있다면?'),
        seyeon('내일도 오빠랑 모험하기! 오빠는?'),
        jeongwoo('내 소원도 방금 네가 말했어.')
    ],
    fish_coelacanth: [
        seyeon('옛날 화석 그림이랑 닮은 물고기야!'),
        jeongwoo('실러캔스다! 지느러미가 작은 발 같아.')
    ],
    fish_oarfish: [
        jeongwoo('긴 은빛 리본 끝에 빨간 왕관이 있어.'),
        seyeon('산갈치야! 용궁에 가는 길인가 봐.')
    ]
};
