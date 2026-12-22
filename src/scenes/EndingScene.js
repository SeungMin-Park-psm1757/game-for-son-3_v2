import { TRAVEL_REWARD } from '../models/PlayerModel.js?v=voyage1';
import { fitBackgroundCover } from '../utils/ImagePresentation.js';
export default class EndingScene extends Phaser.Scene {
    constructor() {
        super('EndingScene');
    }

    create() {
        const width = this.scale.width;
        const height = this.scale.height;

        const { uiManager } = window.gameManagers;
        uiManager.persistentContainer.hidden = true;
        this.events.once('shutdown', () => {
            uiManager.persistentContainer.hidden = false;
            uiManager.renderPersistentUI();
        });
        this.creditsShown = false;

        // 따뜻한 황금색 배경
        fitBackgroundCover(this.add.image(width / 2, height / 2, 'harbor'), width, height);
        this.add.rectangle(width / 2, height / 2, width, height, 0x101d34, 0.38);
        this.cameras.main.fadeIn(1000);

        // 별 파티클 배경
        const g = this.make.graphics({ x: 0, y: 0, add: false });
        g.fillStyle(0xFFD700);
        g.fillCircle(4, 4, 4);
        g.generateTexture('star_particle', 8, 8);

        // 반짝이는 별
        for (let i = 0; i < 30; i++) {
            const star = this.add.image(
                Phaser.Math.Between(0, width),
                Phaser.Math.Between(0, height),
                'star_particle'
            );
            star.setAlpha(Phaser.Math.FloatBetween(0.2, 0.8));
            star.setScale(Phaser.Math.FloatBetween(0.5, 2));
            this.tweens.add({
                targets: star,
                alpha: { from: 0.2, to: 1 },
                scale: { from: star.scale, to: star.scale * 1.5 },
                yoyo: true,
                repeat: -1,
                duration: Phaser.Math.Between(800, 2000),
                delay: Phaser.Math.Between(0, 1000)
            });
        }

        // 엔딩 스토리 대화문
        const storyLines = [
            { speaker: '정우', portrait: 'char_jeongwoo', text: '세연아, 보물섬에서 마지막 보물을 가져왔어.' },
            { speaker: '정우', portrait: 'char_jeongwoo', text: '뚜껑을 열어 봐. 이 안에 든 장난감은 네 거야!' },
            { speaker: '세연', portrait: 'char_seyeon', text: '우와! 오빠, 이번엔 내가 오빠한테 보물을 찾아 줄게!' },
            { speaker: '엄마', portrait: 'char_mom', text: '우리 정우... 보물섬까지 가서 이렇게까지... 엄마가 너무 자랑스럽다 ㅠㅠ' },
            { speaker: '아빠', portrait: 'char_dad', text: '(전화) 정우야! 보물섬의 전설을 이뤘다며?! 최고의 오빠구나! 사랑한다 아들!' },
            { speaker: '정우', portrait: 'char_jeongwoo', text: '히히... 당연하지! 나는 세연이의 최고의 오빠이자, 전설의 낚시꾼이니까!! 😎🐟✨' }
        ];

        this.currentLineIndex = 0;
        this.storyLines = storyLines;

        // 대화 배경 박스
        this.dialogBg = this.add.rectangle(width / 2, height * 0.75, width * 0.9, 366, 0x102c39, 0.96).setStrokeStyle(4, 0xe2bd78)
            .setDepth(10);

        // 초상화 (시각적 크기 약 200px 타겟)
        this.portrait = this.add.image(135, height * 0.75, 'char_jeongwoo').setDepth(11);
        const targetPortraitSize = 200;
        const basePortraitScale = targetPortraitSize / this.portrait.width;
        this.portrait.setScale(basePortraitScale);
        this.portrait.setData('baseScale', basePortraitScale);

        // 이름표
        this.speakerText = this.add.text(240, height * 0.75 - 162, '', {
            fontSize: '28px', fontFamily: 'Arial', color: '#FFD700',
            fontStyle: 'bold', stroke: '#000', strokeThickness: 2
        }).setDepth(11);

        // 본문 텍스트
        this.dialogText = this.add.text(240, height * 0.75 - 116, '', {
            fontSize: '32px', fontFamily: 'Arial', color: '#FFFFFF',
            wordWrap: { width: width * 0.59 }, lineSpacing: 8
        }).setDepth(11);

        // 계속 안내
        this.continueHint = this.add.text(width / 2, height * 0.75 + 147, '화면을 눌러요', {
            fontSize: '26px', fontFamily: 'Arial', color: '#ffedb7'
        }).setOrigin(0.5).setDepth(11);

        this.tweens.add({
            targets: this.continueHint, alpha: { from: 0.3, to: 1 },
            yoyo: true, repeat: -1, duration: 600
        });

        // 타이틀
        this.add.text(width / 2, height * 0.15, '🎉 THE END 🎉', {
            fontSize: '72px', fontFamily: 'Arial', color: '#FFD700',
            stroke: '#102c39', strokeThickness: 8,
            shadow: { offsetX: 3, offsetY: 3, color: '#000', blur: 5, fill: true }
        }).setOrigin(0.5).setDepth(5);

        this.add.text(width / 2, height * 0.28, '정우의 낚시 대모험 — 完', {
            fontSize: '32px', fontFamily: 'Arial', color: '#ffedb7',
            stroke: '#102c39', strokeThickness: 3
        }).setOrigin(0.5).setDepth(5);

        // 첫 대사 표시
        this.showLine(0);

        // 클릭으로 다음 대사 진행
        this.input.on('pointerdown', () => {
            if (this.creditsShown) return;
            this.currentLineIndex++;
            if (this.currentLineIndex < this.storyLines.length) {
                this.showLine(this.currentLineIndex);
            } else {
                this.showCredits();
            }
        });
    }

    showLine(index) {
        const line = this.storyLines[index];
        this.speakerText.setText(line.speaker);
        this.dialogText.setText(line.text);

        // 초상화 전환
        if (this.textures.exists(line.portrait)) {
            this.portrait.setTexture(line.portrait);
        }

        // 등장 애니메이션
        const baseScale = this.portrait.getData('baseScale') || (200 / this.portrait.width);
        this.tweens.add({ targets: this.portrait, scale: { from: baseScale * 0.88, to: baseScale }, duration: 200 });
    }

    showCredits() {
        if (this.creditsShown) return;
        const model = window.gameManagers.playerModel;
        const earned = model.maldives.stage === 'gift';
        if (earned && !model.transitionVoyage('finish')) {
            this.dialogText.setText('저장하지 못했어. 다시 해 볼까?');
            return;
        }
        this.creditsShown = true;
        this.dialogBg.setVisible(false);
        this.portrait.setVisible(false);
        this.speakerText.setVisible(false);
        this.dialogText.setVisible(false);
        this.continueHint.setVisible(false);

        const width = this.scale.width;
        const height = this.scale.height;

        this.add.text(width / 2, height * 0.5, earned
            ? `여행 축하금 +${TRAVEL_REWARD}G!\n\n상점 → 선물에서\n몰디브 티켓을 살 수 있어!`
            : '감사합니다! 정우가 훌륭한 오빠가 되었습니다!\n\n🐟 물고기도, 가족도, 모두 행복합니다 🐟', {
            fontSize: earned ? '34px' : '28px', fontFamily: 'Arial', color: '#ffedb7',
            stroke: '#102c39', strokeThickness: 6,
            align: 'center', lineSpacing: 10
        }).setOrigin(0.5).setDepth(20);

        // 처음으로 돌아가기 버튼
        const restartBtn = this.add.text(width / 2, height * 0.75, '[ 처음 화면으로 돌아가기 ]', {
            fontSize: '32px', fontFamily: 'Arial', color: '#21496a',
            backgroundColor: '#FFF', padding: { x: 20, y: 28 }
        }).setOrigin(0.5).setDepth(20).setInteractive({ useHandCursor: true });

        restartBtn.on('pointerdown', () => {
            this.scene.start('IntroScene');
        });
    }
}
