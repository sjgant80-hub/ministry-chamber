**Live: https://sjgant80-hub.github.io/ministry-chamber/**

# The Chamber

Several AI models answer the same question apart. An answer is kept only when two houses, models that were built
apart, both give it. The rest is flagged or let go. This is the second build of the Ministry of Minds; its law is
[the Constitution](https://github.com/sjgant80-hub/ministry-constitution).

| | |
| --- | --- |
| **4 of 5** | claims passed in the first sitting (29 November 2026): five local models, three houses, 600 questions. H4 failed and stays in red ([the sitting](data/run.json)) |
| **61.2% → 75.6%** | right, of the answers given: the best single model, qwen2.5 14B (600 answers), then the chamber (410) |
| **233 → 100** | wrong answers given in 600 questions: the best single model, then the chamber |
| **5** | claims, each ruled on by code from the raw answers: agreement earns trust, the flag marks the doubt, fewer wrong answers given, it reaches what one mind cannot, kin count once |
| **84 / 84** | planted bugs caught in the gated code: the rule, the claims and the genome cell ([the record](data/gates.json)) |

## Where it stands

- **Written down:** the five claims and exactly how each is counted. A claim that fails will stay on the page, in red.
- **Built:** the rule ([src/chamber.mjs](src/chamber.mjs)). It runs in your browser on the live page: type what four
  witnesses from three houses say, and see what is kept, what is flagged and what is let go.
  - Minds answer apart. Every answer is read by the Constitution's own rule, copied here byte for byte.
  - Houses are counted, not heads. Fine-tunes of one model are one house and one voice.
  - An answer is bonded only when more houses give it than any other answer, and at least two do.
- **Measured, 29 November 2026:** the first sitting. It used the answers five local models gave, plainly and alone,
  to the 600 exam questions of [the Constitution's first trial](https://github.com/sjgant80-hub/ministry-constitution).
  No extra question was asked of any model: `node bench/convene.mjs <the ministry-constitution folder>` put them side
  by side, and the claims ruled on that.
  - **What the numbers mean.** On the 410 questions the chamber answered, qwen2.5 14B alone was right 313 times and
    the chamber 310. So the chamber did not know more than the best single model. What it adds is knowing when to stay
    quiet: it held back on 190 questions, and on those qwen2.5 14B was right just 54 times (H2). That is why it gave
    100 wrong answers where the best model gave 233 (H3).
  - **H4 failed, kept.** Used as a check on the best model, with that model answering whenever the houses do not
    agree, it turned 9 of the model's wrong answers right and 12 of its right answers wrong. It did not reach further.
  - **H5 passed.** Answers that only fine-tunes of one model agreed on were right 16 times of 174 (9.2%), against 310
    of 410 (75.6%) when two houses agreed. Kin agreeing is not a second opinion.
- **Not built:** the second round. When the minds differ, this chamber flags the question and stops. It does not yet
  cross-examine them.
- **Not claimed:** truth by vote. Two houses can share a mistake. Two of the three houses in the first sitting are
  from one maker.

## Run it yourself

```
node --test test/*.test.mjs     # the tests, the page build, the house standard
node scripts/make-page.mjs      # build index.html from page/ and the kernels
```

<details><summary>How it is built</summary>

Built from [the house standard](https://github.com/sjgant80-hub/house-standard): a crystal hero, receipts, a stack,
a glass that runs on your device, and limits one click away. Claims are registered in [CLAIMS.md](CLAIMS.md) before
the sitting, every kernel is mutation-gated, and the page works out every number again in your browser.

</details>

MIT licence (holder Simon Gant). Built by Kar. Supplied by [AI Native Solutions](https://www.ai-nativesolutions.com).

Powered by the Konomi architecture, created by Thomas Frumkin.
