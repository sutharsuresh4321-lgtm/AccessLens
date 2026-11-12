"""
Browser DOM injection script for AccessLens Hybrid Detection.
Evaluates semantic checks, dynamic simulation, media checks, target size, and reflow.
"""

HYBRID_BROWSER_EVAL_SCRIPT = """
(() => {
    const findings = [];

    // Helper to generate a unique readable CSS selector
    function getElementSelector(el) {
        if (!el || el.nodeType !== 1) return 'unknown';
        if (el.id) return '#' + CSS.escape(el.id);
        let path = [];
        while (el && el.nodeType === 1) {
            let selector = el.nodeName.toLowerCase();
            if (el.className && typeof el.className === 'string' && el.className.trim()) {
                const firstClass = el.className.trim().split(/\\s+/)[0];
                if (firstClass && !firstClass.includes(':')) {
                    selector += '.' + CSS.escape(firstClass);
                }
            }
            let sib = el, nth = 1;
            while (sib = sib.previousElementSibling) {
                if (sib.nodeName.toLowerCase() === el.nodeName.toLowerCase()) nth++;
            }
            if (nth > 1) selector += `:nth-of-type(${nth})`;
            path.unshift(selector);
            el = el.parentElement;
            if (path.length >= 3) break;
        }
        return path.join(' > ');
    }

    // 1. Semantic Check: Vague Link Text (WCAG 2.4.4)
    const vaguePhrases = [
        'click here', 'click this', 'read more', 'learn more', 'more',
        'details', 'here', 'link', 'continue', 'view more', 'info'
    ];
    document.querySelectorAll('a').forEach(a => {
        const text = (a.innerText || a.textContent || '').trim().toLowerCase();
        const ariaLabel = (a.getAttribute('aria-label') || '').trim();
        if (!ariaLabel && vaguePhrases.includes(text)) {
            findings.push({
                rule_id: 'vague-link-text',
                impact: 'serious',
                description: `Link has vague, non-descriptive anchor text "${text}" without context or aria-label.`,
                selector: getElementSelector(a),
                html_snippet: a.outerHTML.slice(0, 300),
                failure_summary: `The link text "${text}" fails WCAG 2.4.4 because it gives no clue about the destination when heard out of context by a screen reader.`,
                wcag_tags: ['wcag2a', 'wcag244'],
                detection_method: 'ai-semantic'
            });
        }
    });

    // 2. Semantic Check: Meaningless / Placeholder Image Alt (WCAG 1.1.1)
    const meaninglessAltPatterns = [
        /^image\\d*$/i, /^img\\d*$/i, /^photo\\d*$/i, /^picture\\d*$/i,
        /^graphic\\d*$/i, /^banner\\d*$/i, /^untitled\\d*$/i, /\\.jpg$/i,
        /\\.png$/i, /\\.jpeg$/i, /\\.webp$/i, /\\.gif$/i, /^dsc_\\d+$/i
    ];
    document.querySelectorAll('img[alt]').forEach(img => {
        const alt = (img.getAttribute('alt') || '').trim();
        if (alt && meaninglessAltPatterns.some(pat => pat.test(alt))) {
            findings.push({
                rule_id: 'meaningless-alt',
                impact: 'serious',
                description: `Image alt attribute "${alt}" appears to be a filename or generic placeholder rather than informative text.`,
                selector: getElementSelector(img),
                html_snippet: img.outerHTML.slice(0, 300),
                failure_summary: `Alt text "${alt}" conveys no meaningful description of the image content. Replace with real description or alt="" if decorative.`,
                wcag_tags: ['wcag2a', 'wcag111'],
                detection_method: 'ai-semantic'
            });
        }
    });

    // 3. Semantic Check: Fake Buttons (<div> or <span> with click handler but no role/tabindex) (WCAG 4.1.2, 2.1.1)
    document.querySelectorAll('div, span, a:not([href])').forEach(el => {
        const hasOnClick = el.hasAttribute('onclick') || (el.getAttribute('role') === 'button' && !el.hasAttribute('tabindex'));
        const isButtonRole = el.getAttribute('role') === 'button';
        const hasKeyboard = el.hasAttribute('tabindex') && el.getAttribute('tabindex') !== '-1';
        
        if (hasOnClick && !hasKeyboard) {
            findings.push({
                rule_id: 'fake-button',
                impact: 'critical',
                description: 'Custom clickable element is not keyboard accessible (missing tabindex="0" or native <button>).',
                selector: getElementSelector(el),
                html_snippet: el.outerHTML.slice(0, 300),
                failure_summary: 'Element responds to clicks but cannot receive keyboard focus or Space/Enter key presses.',
                wcag_tags: ['wcag2a', 'wcag211', 'wcag412'],
                detection_method: 'ai-semantic'
            });
        }
    });

    // 4. Semantic Check: Visual Headings (Large/bold paragraph/span without heading tag) (WCAG 1.3.1)
    document.querySelectorAll('p, span').forEach(el => {
        if (el.textContent && el.textContent.trim().length > 4 && el.textContent.trim().length < 80) {
            const style = window.getComputedStyle(el);
            const fontSize = parseFloat(style.fontSize) || 16;
            const fontWeight = parseInt(style.fontWeight) || 400;
            // Detect if rendered significantly larger than body text (>= 22px and bold)
            if (fontSize >= 22 && fontWeight >= 600 && el.children.length === 0) {
                // Check if it's not already inside a heading
                if (!el.closest('h1, h2, h3, h4, h5, h6, [role="heading"]')) {
                    findings.push({
                        rule_id: 'visual-heading',
                        impact: 'moderate',
                        description: `Text "${el.textContent.trim()}" looks visually like a heading (${Math.round(fontSize)}px, weight ${fontWeight}) but lacks semantic heading markup.`,
                        selector: getElementSelector(el),
                        html_snippet: el.outerHTML.slice(0, 300),
                        failure_summary: 'Screen reader users cannot navigate by headings to reach this section title.',
                        wcag_tags: ['wcag2a', 'wcag131'],
                        detection_method: 'ai-semantic'
                    });
                }
            }
        }
    });

    // 5. Semantic Check: Placeholder-only Inputs (WCAG 3.3.2)
    document.querySelectorAll('input:not([type="hidden"]):not([type="submit"]):not([type="button"]):not([type="checkbox"]):not([type="radio"]), textarea').forEach(input => {
        const id = input.id;
        const hasLabel = (id && document.querySelector(`label[for="${CSS.escape(id)}"]`)) || input.closest('label');
        const hasAria = input.getAttribute('aria-label') || input.getAttribute('aria-labelledby');
        const hasPlaceholder = input.hasAttribute('placeholder') && input.getAttribute('placeholder').trim();

        if (!hasLabel && !hasAria && hasPlaceholder) {
            findings.push({
                rule_id: 'placeholder-only-label',
                impact: 'serious',
                description: `Form field relies solely on placeholder="${input.getAttribute('placeholder')}" instead of a permanent visible label.`,
                selector: getElementSelector(input),
                html_snippet: input.outerHTML.slice(0, 300),
                failure_summary: 'Placeholders disappear when typed into and often lack sufficient color contrast.',
                wcag_tags: ['wcag2a', 'wcag332'],
                detection_method: 'ai-semantic'
            });
        }
    });

    // 6. Dynamic/Visual Check: Target Size Minimum 24x24px (WCAG 2.2 SC 2.5.8)
    document.querySelectorAll('button, a[href], input[type="button"], input[type="submit"], [role="button"]').forEach(btn => {
        const rect = btn.getBoundingClientRect();
        // Ignore hidden or zero-dimension elements
        if (rect.width > 0 && rect.height > 0 && (rect.width < 24 || rect.height < 24)) {
            // Check if inline link inside text paragraph (inline exception)
            const isInline = btn.tagName.toLowerCase() === 'a' && window.getComputedStyle(btn).display === 'inline';
            if (!isInline) {
                findings.push({
                    rule_id: 'target-size-minimum',
                    impact: 'moderate',
                    description: `Interactive touch target is only ${Math.round(rect.width)}x${Math.round(rect.height)}px, below WCAG 2.2 min 24x24px requirement.`,
                    selector: getElementSelector(btn),
                    html_snippet: btn.outerHTML.slice(0, 300),
                    failure_summary: 'Small interactive targets lead to accidental clicks by users with fine motor impairments or on touch screens.',
                    wcag_tags: ['wcag22aa', 'wcag258'],
                    detection_method: 'simulation'
                });
            }
        }
    });

    // 7. Media Check: Video / Audio Captions & Autoplay (WCAG 1.2.2, 2.2.2)
    document.querySelectorAll('video').forEach(vid => {
        const tracks = vid.querySelectorAll('track[kind="captions"], track[kind="subtitles"]');
        if (tracks.length === 0) {
            findings.push({
                rule_id: 'media-missing-captions',
                impact: 'critical',
                description: 'HTML5 <video> element lacks a <track kind="captions"> element.',
                selector: getElementSelector(vid),
                html_snippet: vid.outerHTML.slice(0, 300),
                failure_summary: 'Deaf and hard-of-hearing users cannot understand dialogue or auditory context without synchronized captions.',
                wcag_tags: ['wcag2a', 'wcag122'],
                detection_method: 'simulation'
            });
        }
        if (vid.autoplay && !vid.muted) {
            findings.push({
                rule_id: 'media-autoplay',
                impact: 'serious',
                description: 'Video autoplays with unmuted audio, which interferes with screen reader speech synthesis.',
                selector: getElementSelector(vid),
                html_snippet: vid.outerHTML.slice(0, 300),
                failure_summary: 'WCAG 2.2.2 requires audio longer than 3 seconds to have a mechanism to pause, stop, or control volume.',
                wcag_tags: ['wcag2a', 'wcag222'],
                detection_method: 'simulation'
            });
        }
    });

    // 8. Reflow Simulation: Check if body causes horizontal scroll
    const hasHorizontalOverflow = document.documentElement.scrollWidth > document.documentElement.clientWidth;
    if (hasHorizontalOverflow) {
        findings.push({
            rule_id: 'reflow-horizontal-scroll',
            impact: 'moderate',
            description: 'Page has horizontal scrolling overflow, failing responsive reflow requirements.',
            selector: 'html',
            html_snippet: '<html ...>',
            failure_summary: 'WCAG 1.4.10 requires content to reflow vertically without horizontal scrolling up to 400% zoom (320px width).',
            wcag_tags: ['wcag21aa', 'wcag1410'],
            detection_method: 'simulation'
        });
    }

    // Extract body text sample for readability analysis
    const bodyText = document.body ? (document.body.innerText || '').slice(0, 4000) : '';

    return {
        findings: findings,
        bodyTextSample: bodyText
    };
})()
"""
