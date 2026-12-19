import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { MAP_PATH } from "../../app/navigation";
import { Button } from "../../components/Button";
import { GlowingEdgeCard } from "../../components/GlowingEdgeCard";
import { TextField } from "../../components/TextField";

/** Home-page card: the visitor enters an address and goes to the map of that area. */
export function AddressCard() {
  const navigate = useNavigate();
  const [address, setAddress] = useState("");
  const [error, setError] = useState<string>();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = address.trim();
    if (!trimmed) {
      setError("Enter an address to get started.");
      return;
    }
    navigate(`${MAP_PATH}?${new URLSearchParams({ address: trimmed })}`);
  }

  return (
    <GlowingEdgeCard className="shadow-glow">
      <form onSubmit={handleSubmit} aria-labelledby="address-card-title" className="flex flex-col gap-4 p-6">
        <div>
          <h2 id="address-card-title" className="text-lg font-semibold text-molten-300">
            Know your area&apos;s AQI
          </h2>
          <p className="mt-1 text-sm text-ink-muted">Enter an address to see live air quality and dust hotspots nearby.</p>
        </div>
        <TextField
          label="Address"
          placeholder="e.g. Jeedimetla, Hyderabad"
          autoComplete="street-address"
          value={address}
          error={error}
          onChange={(event) => {
            setAddress(event.target.value);
            setError(undefined);
          }}
        />
        <Button type="submit">Get started</Button>
      </form>
    </GlowingEdgeCard>
  );
}
