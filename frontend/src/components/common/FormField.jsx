import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

export default function FormField({
  name,
  label,
  icon: Icon,
  error,
  password,
  t,
  ...props
}) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="mb-5">
      <label htmlFor={name} className="mb-[9px] block text-[17px] font-medium">
        {t(label)}
      </label>
      <div
        className={`flex items-center rounded-lg border bg-white pl-3.5 text-[#8a919c] transition-[border-color,box-shadow] focus-within:border-[#477218] focus-within:shadow-[0_0_0_3px_#47721830] ${error ? "border-[#a32c32]" : "border-[#d8dce1]"}`}
      >
        <Icon size={18} className="shrink-0" aria-hidden="true" />
        <input
          {...props}
          id={name}
          name={name}
          placeholder={t(props.placeholder)}
          type={
            password ? (visible ? "text" : "password") : props.type || "text"
          }
          aria-invalid={!!error}
          aria-describedby={error ? `${name}-error` : undefined}
          className="h-14 min-w-0 w-full rounded-md border-0 bg-transparent px-3 text-[18px] text-slate-brand outline-none placeholder:text-[17px] placeholder:text-[#9298a2] focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-[#477218] max-[760px]:placeholder:text-[16px]"
        />
        {password && (
          <button
            type="button"
            className="grid min-h-14 min-w-12 place-items-center text-[#7c8490] hover:text-slate-brand"
            aria-label={t(
              visible ? "Sembunyikan kata sandi" : "Tampilkan kata sandi",
            )}
            onClick={() => setVisible(!visible)}
          >
            {visible ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        )}
      </div>
      {error && (
        <p
          className="mt-[7px] text-[14px] leading-[1.7] text-[#a32c32]"
          id={`${name}-error`}
        >
          {t(error)}
        </p>
      )}
    </div>
  );
}
