import { deletionDate, RETENTION_DAYS } from "@/lib/privacy";
import { formatExchangeDate } from "@/lib/messages";

/** Plain-language answer to "what happens to my data?", shown at the bottom of each participant's page. */
export default function PrivacyNote({ exchangeDate }: { exchangeDate: string }) {
  const deleteOn = formatExchangeDate(deletionDate(exchangeDate));
  return (
    <section className="card privacy-note" aria-labelledby="privacy-heading">
      <details>
        <summary id="privacy-heading">🔒 Your data &amp; privacy</summary>
        <ul>
          <li>
            <strong>What&apos;s stored:</strong> your name (as your organiser typed it), your wishlist, your guess and,
            if you post one, your gift photo. No email, phone number, account or password.
          </li>
          <li>
            <strong>Who sees what:</strong> your Secret Santa sees your wishlist. Your organiser sees only whether you&apos;ve
            opened your link, added a wishlist and revealed your match, not who you&apos;re gifting or who you guessed.
            On party day everyone in this exchange sees who their Santa was and the photo wall.
          </li>
          <li>
            <strong>How long:</strong> everything for this exchange is <strong>deleted automatically on {deleteOn}</strong>,
            {" "}{RETENTION_DAYS} days after the exchange. You can remove your photo yourself any time.
          </li>
          <li>
            <strong>No tracking:</strong> no ads, analytics or third-party scripts. Your link is your key, so please
            don&apos;t share it.
          </li>
        </ul>
      </details>
    </section>
  );
}
