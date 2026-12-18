const menuButton = document.querySelector('.menu-toggle');
const navigation = document.querySelector('.site-nav');
const header = document.querySelector('[data-header]');

function closeMenu() {
  navigation.classList.remove('is-open');
  menuButton.setAttribute('aria-expanded', 'false');
  menuButton.setAttribute('aria-label', 'मेनू खोलें');
}

menuButton.addEventListener('click', () => {
  const isOpen = menuButton.getAttribute('aria-expanded') === 'true';
  if (isOpen) {
    closeMenu();
    return;
  }
  navigation.classList.add('is-open');
  menuButton.setAttribute('aria-expanded', 'true');
  menuButton.setAttribute('aria-label', 'मेनू बंद करें');
});

navigation.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', closeMenu);
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    closeMenu();
  }
});

document.addEventListener('click', (event) => {
  if (!navigation.contains(event.target) && !menuButton.contains(event.target)) {
    closeMenu();
  }
});

function updateHeader() {
  header.classList.toggle('scrolled', window.scrollY > 12);
}

updateHeader();
window.addEventListener('scroll', updateHeader, { passive: true });

const form = document.querySelector('#subscribe-form');
const status = document.querySelector('#form-status');

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  status.className = 'form-status';

  if (!form.checkValidity()) {
    form.reportValidity();
    status.textContent = 'कृपया सभी आवश्यक जानकारी भरें।';
    status.classList.add('error');
    return;
  }

  const data = new FormData(form);
  const payload = {
    name: data.get('name'),
    email: data.get('email'),
    country: data.get('country'),
    interests: data.getAll('interests'),
    consent: data.get('consent') === 'on',
  };

  if (payload.interests.length === 0) {
    status.textContent = 'कृपया कम से कम एक विषय चुनें।';
    status.classList.add('error');
    return;
  }

  const submitButton = form.querySelector('button[type="submit"]');
  const buttonLabel = submitButton.querySelector('span');
  const originalLabel = buttonLabel.textContent;
  submitButton.disabled = true;
  buttonLabel.textContent = 'जुड़ रहे हैं…';
  status.textContent = 'आपकी जानकारी सुरक्षित हो रही है…';

  try {
    const response = await fetch('/api/subscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const result = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(result.error || 'सदस्यता नहीं हो सकी। कृपया फिर कोशिश करें।');
    }

    status.textContent = result.created
      ? `धन्यवाद, ${payload.name}! आप पाठक सूची में जुड़ गए हैं।`
      : `नमस्कार, ${payload.name}! आपकी पसंद अपडेट हो गई है।`;
    status.classList.add('success');
    form.reset();
  } catch (error) {
    status.textContent = error instanceof TypeError
      ? 'कनेक्शन नहीं हो सका। कृपया फिर कोशिश करें।'
      : error.message;
    status.classList.add('error');
  } finally {
    submitButton.disabled = false;
    buttonLabel.textContent = originalLabel;
  }
});

form.addEventListener('input', () => {
  if (status.classList.contains('error')) {
    status.textContent = '';
    status.className = 'form-status';
  }
});

document.querySelector('[data-year]').textContent = new Date().getFullYear();
