(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.BibliaOneDeletion = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var TARGET_EMAIL = 'bibliaoneapp@gmail.com';
  var APP_NAME = 'Biblia One: A Palavra de Deus';
  var PACKAGE_ID = 'com.bibleaone.aoa';
  var DEVELOPER_NAME = 'QQ Dev Studio';
  var EMAIL_SUBJECT = 'Pedido de Exclusão de Conta - Biblia One: A Palavra de Deus';

  var REASON_LABELS = {
    '': 'Não especificado',
    nao_uso: 'Deixei de utilizar a aplicação',
    privacidade: 'Preocupações com privacidade ou proteção de dados',
    outra_conta: 'Pretendo criar ou utilizar outra conta',
    problemas_tecnicos: 'Dificuldades técnicas na aplicação',
    outro: 'Outro motivo'
  };

  function resolveReasonLabel(reasonCode) {
    if (!reasonCode) {
      return REASON_LABELS[''];
    }
    return REASON_LABELS[reasonCode] || String(reasonCode);
  }

  function validateDeletionForm(input) {
    var data = input || {};
    var identifier = typeof data.accountIdentifier === 'string' ? data.accountIdentifier.trim() : '';
    var confirmed = Boolean(data.confirmed);
    var errors = {};

    if (!identifier) {
      errors.accountIdentifier = 'Introduza o e-mail ou nome de utilizador associado à sua conta.';
    } else if (identifier.length < 3) {
      errors.accountIdentifier = 'O identificador da conta deve ter pelo menos 3 caracteres.';
    } else if (identifier.indexOf('@') !== -1) {
      var emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailPattern.test(identifier)) {
        errors.accountIdentifier = 'Introduza um endereço de e-mail válido.';
      }
    }

    if (!confirmed) {
      errors.confirmed = 'É obrigatório confirmar que pretende eliminar permanentemente a sua conta e os seus dados.';
    }

    return {
      valid: Object.keys(errors).length === 0,
      errors: errors
    };
  }

  function formatDeletionRequest(input) {
    var data = input || {};
    var identifier = typeof data.accountIdentifier === 'string' ? data.accountIdentifier.trim() : '';
    var reasonLabel = resolveReasonLabel(data.reason);
    var notes = typeof data.notes === 'string' ? data.notes.trim() : '';
    var dateStr = data.dateString || new Date().toISOString().split('T')[0];

    var lines = [
      'Exmo(a). Suporte da ' + DEVELOPER_NAME + ',',
      '',
      'Venho por este meio solicitar a exclusão permanente da minha conta e de todos os dados pessoais associados na aplicação ' + APP_NAME + '.',
      '',
      'Dados do Pedido:',
      '- Aplicação: ' + APP_NAME,
      '- ID do Pacote: ' + PACKAGE_ID,
      '- Desenvolvedor: ' + DEVELOPER_NAME,
      '- E-mail ou utilizador da conta: ' + identifier,
      '- Motivo da exclusão: ' + reasonLabel,
      '- Data do pedido: ' + dateStr
    ];

    if (notes) {
      lines.push('- Observações adicionais: ' + notes);
    }

    lines.push(
      '',
      'Declaração de Confirmação:',
      'Confirmo que desejo eliminar permanentemente a minha conta e todos os dados associados na aplicação ' + APP_NAME + ', compreendendo que esta ação é irreversível após o processamento (até 7 dias úteis).',
      '',
      'Com os melhores cumprimentos.'
    );

    return lines.join('\n');
  }

  function buildMailtoUrl(input) {
    var body = formatDeletionRequest(input);
    return (
      'mailto:' +
      TARGET_EMAIL +
      '?subject=' +
      encodeURIComponent(EMAIL_SUBJECT) +
      '&body=' +
      encodeURIComponent(body)
    );
  }

  function copyTextToClipboard(text, doc, nav) {
    if (nav && nav.clipboard && typeof nav.clipboard.writeText === 'function') {
      return nav.clipboard.writeText(text).then(
        function () {
          return true;
        },
        function () {
          return fallbackCopy(text, doc);
        }
      );
    }
    return Promise.resolve(fallbackCopy(text, doc));
  }

  function fallbackCopy(text, doc) {
    if (!doc || !doc.body) {
      return false;
    }
    var textarea = doc.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    textarea.style.left = '-9999px';
    doc.body.appendChild(textarea);
    textarea.select();
    var copied = false;
    try {
      copied = doc.execCommand('copy');
    } catch (e) {
      copied = false;
    }
    doc.body.removeChild(textarea);
    return copied;
  }

  function initDeletionPage(doc, win) {
    if (!doc) {
      return;
    }
    var form = doc.getElementById('deletion-form');
    if (!form) {
      return;
    }

    var accountInput = doc.getElementById('account-identifier');
    var reasonSelect = doc.getElementById('deletion-reason');
    var confirmCheckbox = doc.getElementById('confirm-deletion');
    var accountError = doc.getElementById('account-error');
    var confirmError = doc.getElementById('confirm-error');
    var previewSection = doc.getElementById('request-preview-section');
    var previewTextEl = doc.getElementById('generated-email-text');
    var mailtoFallbackLink = doc.getElementById('mailto-fallback-link');
    var copyBtn = doc.getElementById('copy-request-btn');
    var copyFeedback = doc.getElementById('copy-feedback');

    function clearFieldErrors() {
      if (accountError) {
        accountError.textContent = '';
        accountError.hidden = true;
      }
      if (accountInput) {
        accountInput.setAttribute('aria-invalid', 'false');
      }
      if (confirmError) {
        confirmError.textContent = '';
        confirmError.hidden = true;
      }
    }

    if (accountInput) {
      accountInput.addEventListener('input', function () {
        if (accountError && !accountError.hidden) {
          accountError.textContent = '';
          accountError.hidden = true;
          accountInput.setAttribute('aria-invalid', 'false');
        }
      });
    }

    if (confirmCheckbox) {
      confirmCheckbox.addEventListener('change', function () {
        if (confirmError && !confirmError.hidden && confirmCheckbox.checked) {
          confirmError.textContent = '';
          confirmError.hidden = true;
        }
      });
    }

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      clearFieldErrors();

      var payload = {
        accountIdentifier: accountInput ? accountInput.value : '',
        reason: reasonSelect ? reasonSelect.value : '',
        confirmed: confirmCheckbox ? confirmCheckbox.checked : false
      };

      var validation = validateDeletionForm(payload);
      if (!validation.valid) {
        if (validation.errors.accountIdentifier && accountError && accountInput) {
          accountError.textContent = validation.errors.accountIdentifier;
          accountError.hidden = false;
          accountInput.setAttribute('aria-invalid', 'true');
          accountInput.focus();
        } else if (validation.errors.confirmed && confirmError) {
          confirmError.textContent = validation.errors.confirmed;
          confirmError.hidden = false;
          if (confirmCheckbox) {
            confirmCheckbox.focus();
          }
        }
        return;
      }

      var formattedBody = formatDeletionRequest(payload);
      var mailtoUrl = buildMailtoUrl(payload);

      if (previewTextEl) {
        previewTextEl.textContent =
          'Para: ' +
          TARGET_EMAIL +
          '\nAssunto: ' +
          EMAIL_SUBJECT +
          '\n\n' +
          formattedBody;
      }

      if (mailtoFallbackLink) {
        mailtoFallbackLink.setAttribute('href', mailtoUrl);
      }

      if (copyFeedback) {
        copyFeedback.textContent = '';
      }

      if (previewSection) {
        previewSection.hidden = false;
        previewSection.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }

      if (win && win.location) {
        try {
          win.location.href = mailtoUrl;
        } catch (err) {
          // Fallback preview remains visible on page
        }
      }
    });

    if (copyBtn && previewTextEl) {
      copyBtn.addEventListener('click', function () {
        var textToCopy = previewTextEl.textContent || '';
        var nav = win ? win.navigator : null;
        copyTextToClipboard(textToCopy, doc, nav).then(function (ok) {
          if (copyFeedback) {
            copyFeedback.textContent = ok
              ? 'Texto do pedido copiado para a área de transferência.'
              : 'Selecione o texto acima manualmente para copiar.';
          }
        });
      });
    }
  }

  if (typeof document !== 'undefined' && typeof window !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () {
        initDeletionPage(document, window);
      });
    } else {
      initDeletionPage(document, window);
    }
  }

  return {
    TARGET_EMAIL: TARGET_EMAIL,
    APP_NAME: APP_NAME,
    PACKAGE_ID: PACKAGE_ID,
    DEVELOPER_NAME: DEVELOPER_NAME,
    EMAIL_SUBJECT: EMAIL_SUBJECT,
    validateDeletionForm: validateDeletionForm,
    formatDeletionRequest: formatDeletionRequest,
    buildMailtoUrl: buildMailtoUrl,
    initDeletionPage: initDeletionPage
  };
});
