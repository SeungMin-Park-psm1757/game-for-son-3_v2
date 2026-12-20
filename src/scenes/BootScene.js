import { registerMarineFrames } from '../utils/WaterScene.js';
import { chooseImageFilter } from '../utils/ImagePresentation.js';

export default class BootScene extends Phaser.Scene {
    constructor() {
        super('BootScene');
    }

    preload() {
        this.load.image('harbor', 'assets/images/v3-harbor.svg');
        console.log("BootScene: Preloading assets...");

        // 이미지 에셋 로드 (지역별 배경)
        this.load.image('bg_freshwater', 'assets/cove-preview/freshwater.png');
        this.load.image('bg_coast', 'assets/cove-preview/coast.png');
        this.load.image('bg_sea', 'assets/cove-preview/sea.png');
        this.load.image('bg_treasure_island', 'assets/cove-preview/treasure.png');
        this.load.image('lure', 'assets/harbor/lure.png');

        // 캐릭터 성장 스프라이트 변형 (Rod Power 1~20 레벨 전체 렌더링)
        for (let lv = 1; lv <= 20; lv++) {
            this.load.image(`char_lv${lv}`, `assets/harbor/char_lv${lv}.png`);
        }

        // 민물 (Region 1 - 8마리)
        this.load.image('fish_pirami', 'assets/harbor/fish_pirami.png');
        this.load.image('fish_loach', 'assets/harbor/fish_loach.png');
        this.load.image('fish_boonguh', 'assets/harbor/fish_boonguh.png');
        this.load.image('fish_smelt', 'assets/harbor/fish_smelt.png');
        this.load.image('fish_catfish', 'assets/harbor/fish_catfish.png');
        this.load.image('fish_ssogari', 'assets/harbor/fish_ssogari.png');
        this.load.image('fish_carp', 'assets/harbor/fish_carp.png');
        this.load.image('fish_gamulchi', 'assets/harbor/fish_gamulchi.png');

        // 연안 (Region 2 - 10마리)
        this.load.image('fish_mangdoong', 'assets/harbor/fish_mangdoong.png');
        this.load.image('fish_anchovy', 'assets/harbor/fish_anchovy.png');
        this.load.image('fish_gizzard_shad', 'assets/harbor/fish_gizzard_shad.png');
        this.load.image('fish_urock', 'assets/harbor/fish_urock.png');
        this.load.image('fish_webfoot_octopus', 'assets/harbor/fish_webfoot_octopus.png');
        this.load.image('fish_flounder', 'assets/harbor/fish_flounder.png');
        this.load.image('fish_gwangeo', 'assets/harbor/fish_gwangeo.png');
        this.load.image('fish_sea_bass', 'assets/harbor/fish_sea_bass.png');
        this.load.image('fish_black_porgy', 'assets/harbor/fish_black_porgy.png');
        this.load.image('fish_chamdom', 'assets/harbor/fish_chamdom.png');

        // 먼 바다 (Region 3 - 15마리)
        this.load.image('fish_godeungeo', 'assets/harbor/fish_godeungeo.png');
        this.load.image('fish_squid', 'assets/harbor/fish_squid.png');
        this.load.image('fish_saury', 'assets/harbor/fish_saury.png');
        this.load.image('fish_spanish_mackerel', 'assets/harbor/fish_spanish_mackerel.png');
        this.load.image('fish_salmon', 'assets/harbor/fish_salmon.png');
        this.load.image('fish_pollack', 'assets/harbor/fish_pollack.png');
        this.load.image('fish_galchi', 'assets/harbor/fish_galchi.png');
        this.load.image('fish_cod', 'assets/harbor/fish_cod.png');
        this.load.image('fish_monkfish', 'assets/harbor/fish_monkfish.png');
        this.load.image('fish_bangeo', 'assets/harbor/fish_bangeo.png');
        this.load.image('fish_tuna', 'assets/harbor/fish_tuna.png');
        this.load.image('fish_sunfish', 'assets/harbor/fish_sunfish.png');
        this.load.image('fish_striped_jewfish', 'assets/harbor/fish_striped_jewfish.png');
        this.load.image('fish_whale_shark', 'assets/harbor/fish_whale_shark.png');
        this.load.image('fish_cheongsaechi', 'assets/harbor/fish_cheongsaechi.png');

        // 스토리 캐릭터 초상화 로드
        this.load.image('char_dad', 'assets/harbor/char_dad.png');
        this.load.image('char_mom', 'assets/harbor/char_mom.png');
        this.load.image('char_seyeon', 'assets/harbor/char_seyeon.png');
        this.load.image('char_jeongwoo', 'assets/harbor/char_jeongwoo.png');
        this.load.image('char_shopkeeper', 'assets/harbor/char_shopkeeper.png');
        this.load.image('decor_coral_garden', 'assets/harbor/decor_coral_garden.png');
        this.load.image('decor_shell_bed', 'assets/harbor/decor_shell_bed.png');
        this.load.image('decor_bubble_fountain', 'assets/harbor/decor_bubble_fountain.png');
        this.load.image('decor_treasure_castle', 'assets/harbor/decor_treasure_castle.png');
        this.load.image('decor_kelp_arch', 'assets/harbor/decor_kelp_arch.png');
        this.load.image('decor_moon_rocks', 'assets/harbor/decor_moon_rocks.png');
        this.load.image('platform_dock', 'assets/harbor/platform_dock.png');
        this.load.image('platform_pier', 'assets/cove-preview/pier.png');
        this.load.image('platform_boat', 'assets/harbor/platform_boat.png');
        this.load.image('platform_sandbar', 'assets/harbor/platform_sandbar.png');

        // 특별 아이템
        this.load.image('item_shoe', 'assets/harbor/item_shoe.png');
        this.load.image('item_trash', 'assets/harbor/item_trash.png');
        this.load.image('item_treasure', 'assets/harbor/item_treasure.png');

        // 보물섬 (Region 4 - 14마리)
        this.load.image('fish_flying_fish', 'assets/harbor/fish_flying_fish.png');
        this.load.image('fish_parrotfish', 'assets/harbor/fish_parrotfish.png');
        this.load.image('fish_lionfish', 'assets/harbor/fish_lionfish.png');
        this.load.image('fish_moray_eel', 'assets/harbor/fish_moray_eel.png');
        this.load.image('fish_barracuda', 'assets/harbor/fish_barracuda.png');
        this.load.image('fish_mahi_mahi', 'assets/harbor/fish_mahi_mahi.png');
        this.load.image('fish_giant_trevally', 'assets/harbor/fish_giant_trevally.png');
        this.load.image('fish_sailfish', 'assets/harbor/fish_sailfish.png');
        this.load.image('fish_hammerhead', 'assets/harbor/fish_hammerhead.png');
        this.load.image('fish_manta_ray', 'assets/harbor/fish_manta_ray.png');
        this.load.image('fish_giant_squid', 'assets/harbor/fish_giant_squid.png');
        this.load.image('fish_oarfish', 'assets/harbor/fish_oarfish.png');
        this.load.image('fish_coelacanth', 'assets/harbor/fish_coelacanth.png');
        this.load.image('fish_golden_fish', 'assets/harbor/fish_golden_fish.png');

        // 보물섬 전용 특수 아이템
        this.load.image('item_treasure_map', 'assets/harbor/item_treasure_map.png');
        this.load.image('item_pirates_sword', 'assets/harbor/item_pirates_sword.png');
        this.load.image('item_pearl', 'assets/harbor/item_pearl.png');
        this.load.image('item_crown', 'assets/harbor/item_crown.png');

        this.load.image('bg_aquarium', 'assets/cove-preview/reef.png');
        for (const sheet of ['marine', 'shallows', 'angler', 'river', 'salt', 'deep', 'boats']) {
            this.load.image('cove_' + sheet, `assets/cove-preview/${sheet}.png`);
        }
        for (const key of ['fish_moon_carp', 'fish_storm_tuna']) {
            this.load.image(key, `assets/harbor/${key}.png`);
        }

        // 배경음악 로드
        this.load.audio('bgm', 'assets/audio/back.mp3');
    }

    create() {
        registerMarineFrames(this.textures);
        this.textures.get('bg_aquarium').setFilter(Phaser.Textures.FilterMode.LINEAR);
        // Filter original high-res fish while keeping small pixel-art sprites crisp.
        const fishKeys = [
            'fish_pirami', 'fish_loach', 'fish_boonguh', 'fish_smelt', 'fish_catfish', 'fish_ssogari', 'fish_carp', 'fish_gamulchi',
            'fish_mangdoong', 'fish_anchovy', 'fish_gizzard_shad', 'fish_urock', 'fish_webfoot_octopus', 'fish_flounder', 'fish_gwangeo', 'fish_sea_bass', 'fish_black_porgy', 'fish_chamdom',
            'fish_godeungeo', 'fish_squid', 'fish_saury', 'fish_spanish_mackerel', 'fish_salmon', 'fish_pollack', 'fish_galchi', 'fish_cod', 'fish_monkfish', 'fish_bangeo', 'fish_tuna', 'fish_sunfish', 'fish_striped_jewfish', 'fish_whale_shark', 'fish_cheongsaechi',
            'fish_flying_fish', 'fish_parrotfish', 'fish_lionfish', 'fish_moray_eel', 'fish_barracuda', 'fish_mahi_mahi', 'fish_giant_trevally', 'fish_sailfish', 'fish_hammerhead', 'fish_manta_ray', 'fish_giant_squid', 'fish_oarfish', 'fish_coelacanth', 'fish_golden_fish',
            'item_shoe', 'item_trash', 'item_treasure', 'item_treasure_map', 'item_pirates_sword', 'item_pearl', 'item_crown',
            'decor_coral_garden', 'decor_shell_bed', 'decor_bubble_fountain', 'decor_treasure_castle', 'decor_kelp_arch', 'decor_moon_rocks',
            'platform_dock', 'platform_boat', 'platform_sandbar'
        ];
        [...fishKeys, 'bg_freshwater', 'bg_coast', 'bg_sea', 'bg_treasure_island'].forEach(key => {
            if (!this.textures.exists(key)) return;
            const tex = this.textures.get(key);
            const source = tex.source?.[0];
            const filter = chooseImageFilter(key, source?.width || 0, source?.height || 0);
            tex.setFilter(filter === 'linear'
                ? Phaser.Textures.FilterMode.LINEAR
                : Phaser.Textures.FilterMode.NEAREST);
        });

        this.textures.get('platform_pier').setFilter(Phaser.Textures.FilterMode.LINEAR);
        // 에셋 로딩이 끝나면 IntroScene으로 전환
        this.scene.start('IntroScene');
    }
}
