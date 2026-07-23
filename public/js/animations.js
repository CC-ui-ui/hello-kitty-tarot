/** Animation helpers for shuffle, flip, particles */

const Animations = {
  scatterPositions(count, areaWidth, areaHeight, cardW, cardH) {
    const cols = Math.ceil(Math.sqrt(count * (areaWidth / areaHeight)));
    const rows = Math.ceil(count / cols);
    const cellW = (areaWidth - cardW) / Math.max(cols - 1, 1);
    const cellH = (areaHeight - cardH) / Math.max(rows - 1, 1);
    const positions = [];

    for (let i = 0; i < count; i++) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const jitterX = (Math.random() - 0.5) * cellW * 0.5;
      const jitterY = (Math.random() - 0.5) * cellH * 0.5;
      const x = Math.min(Math.max(col * cellW + jitterX, 0), areaWidth - cardW);
      const y = Math.min(Math.max(row * cellH + jitterY, 0), areaHeight - cardH);
      const rot = (Math.random() - 0.5) * 50;
      positions.push({ x, y, rot, z: i });
    }
    return positions;
  },

  shuffleDeck(cards, areaWidth, areaHeight, cardW, cardH) {
    return new Promise(resolve => {
      cards.forEach(card => {
        const sx = (Math.random() - 0.5) * 80;
        const sy = (Math.random() - 0.5) * 60;
        const sr = (Math.random() - 0.5) * 40;
        card.style.setProperty('--sx', `${sx}px`);
        card.style.setProperty('--sy', `${sy}px`);
        card.style.setProperty('--sr', `${sr}deg`);
        card.classList.add('shuffling');
        card.style.animation = 'shuffle 1.5s ease-in-out';
      });

      setTimeout(() => {
        const positions = Animations.scatterPositions(
          cards.length, areaWidth, areaHeight, cardW, cardH
        );
        cards.forEach((card, i) => {
          card.classList.remove('shuffling');
          card.style.animation = '';
          const p = positions[i];
          card.style.left = `${p.x}px`;
          card.style.top = `${p.y}px`;
          card.style.transform = `rotate(${p.rot}deg)`;
          card.style.zIndex = p.z;
          card.dataset.rot = p.rot;
        });
        resolve();
      }, 1500);
    });
  },

  flipCard(cardEl) {
    return new Promise(resolve => {
      cardEl.classList.add('flipping');
      setTimeout(() => {
        cardEl.classList.remove('flipping');
        resolve();
      }, 600);
    });
  },

  burstParticles(container, x, y) {
    for (let i = 0; i < 8; i++) {
      const p = document.createElement('div');
      p.className = 'particle';
      const angle = (i / 8) * Math.PI * 2;
      const dist = 30 + Math.random() * 20;
      p.style.left = `${x}px`;
      p.style.top = `${y}px`;
      p.style.setProperty('--tx', `${Math.cos(angle) * dist}px`);
      p.style.setProperty('--ty', `${Math.sin(angle) * dist}px`);
      container.appendChild(p);
      setTimeout(() => p.remove(), 600);
    }
  },

  flyCardToSlot(fromEl, slotEl) {
    return new Promise(resolve => {
      const from = fromEl.getBoundingClientRect();
      const to = slotEl.getBoundingClientRect();

      const ghost = fromEl.cloneNode(true);
      ghost.className = 'fly-card';
      ghost.style.width = `${from.width}px`;
      ghost.style.height = `${from.height}px`;
      ghost.style.left = `${from.left}px`;
      ghost.style.top = `${from.top}px`;
      document.body.appendChild(ghost);

      requestAnimationFrame(() => {
        ghost.style.transition = 'all 0.45s cubic-bezier(0.34, 1.2, 0.64, 1)';
        ghost.style.left = `${to.left}px`;
        ghost.style.top = `${to.top}px`;
        ghost.style.width = `${to.width}px`;
        ghost.style.height = `${to.height}px`;
        ghost.style.transform = 'rotate(0deg) scale(1)';
        ghost.style.opacity = '0.95';
      });

      setTimeout(() => {
        ghost.remove();
        playLandSound();
        resolve();
      }, 460);
    });
  },
};
