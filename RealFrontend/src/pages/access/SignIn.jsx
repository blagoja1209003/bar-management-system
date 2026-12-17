//cela avtentikacija da odi preku auth tuka nisto ne se slucuva od toj aspekt
import { signIn } from "../../api/auth";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { DismissibleNotice } from '../../components/ui/DismissibleNotice';
import { useState } from 'react'
import { useNavigate } from 'react-router-dom';

import { getStoredTabletToken, removeStoredTabletToken } from '../../api/tablets';

export function SignIn(){
  const [username, setUsername]=useState('');
  const [credential, setCredential]=useState('');
  const [errors, setErrors]=useState({});
  const [isBadSubmit, setIsBadSubmit]=useState(false);
  const [isSubmitting, setIsSubmitting]=useState(false);
  const [authenticationError, setAuthenticationError]=useState('');

  const navigate = useNavigate();
  const isManagementMode = username.trim().length > 0;

  function handleUsernameChange(event) {
  const nextUsername = event.target.value;

  setUsername(nextUsername);

  if (!nextUsername.trim()) {
    setCredential('');
  }
}
function handleCredentialChange(event) {
  const nextCredential = event.target.value;

  if (isManagementMode) {
    setCredential(nextCredential);
    return;
  }

  const digitsOnly = nextCredential
    .replace(/\D/g, '')
    .slice(0, 4);

  setCredential(digitsOnly);
    }

  async function handleSubmit(e){
    e.preventDefault();
    if(isSubmitting){
      return;
    }
    const validationErrors = validateForm({credential, isManagementMode,});
    setErrors(validationErrors);
    if(Object.keys(validationErrors).length>0){
      setIsBadSubmit(true);
      return;
    }
    setIsBadSubmit(false);

    const tabletToken = getStoredTabletToken();

    if (!isManagementMode && !tabletToken) {
      navigate('/tablet-not-registered', {
        replace: true,
      });

      return;
    }

    setAuthenticationError('');
    setIsSubmitting(true);

    try{
      const result=await signIn({username: username.trim()||null, credential})
      //mora da e posle avtentikacija
      if (result.accessMode === 'management') {
        const managementDestination =
          tabletToken
            ? '/management'
            : '/tablet-registration';

        navigate(managementDestination, {
          replace: true,
        });

        return;
      }
      navigate(
        '/station-config', {
          replace: true,
        }
      );
    }catch(error){
     if (
     error.code === 'TABLET_NOT_VERIFIED'
      ) {
     removeStoredTabletToken();

      navigate('/tablet-not-registered', {
       replace: true,
     });

      return;
     }

      setAuthenticationError(error.message);
    }finally{
      setIsSubmitting(false)
    }
  }
 function validateForm({
      credential,
      isManagementMode,
    }) {
      const newErrors = {};

      if (
        !isManagementMode &&
        !/^\d{4}$/.test(credential)
      ) {
        newErrors.credential =
          'PIN must contain exactly 4 digits.';
      }

      if (
        isManagementMode &&
        !credential
      ) {
        newErrors.credential =
          'Password is required.';
      }

      return newErrors;
    }

  
  return(
    <main className="flex min-h-screen w-full items-center justify-center bg-[#f7f8f6] p-6">
      <section className="grid w-full max-w-5xl overflow-hidden rounded-3xl border border-[#dce3df] bg-white shadow-xl md:grid-cols-[0.9fr_1.1fr]">
        <aside className="flex flex-col justify-center bg-[#eef5ef] p-10 lg:p-12">
          <h2 className="max-w-sm text-5xl font-extrabold leading-tight tracking-tight text-[#064e3b]">
            Good to see you.
          </h2>

          <p className="mt-5 max-w-sm text-xl leading-relaxed text-[#657b69]">
            Hope you are looking forward to a great shift.
          </p>

          <div className="mt-10 flex justify-center">
            <img
              src="/images/bar-welcome.png"
              alt="A warm and welcoming bar"
              className="h-56 w-full max-w-md object-contain"
            />
          </div>
        </aside>
        <form className='flex flex-col justify-center bg-white p-10 lg:p-12' onSubmit={handleSubmit}>
            <p className="text-lg font-extrabold tracking-[0.12em] text-[#086c42]">
              SIGN IN
            </p>
            <p className="mt-3 text-xl text-[#65716b]">
              Sign in to start your shift.
            </p>
          <div className="mt-8 flex flex-col gap-5">
            <Input label="Username" error={errors.username} value={username} onChange={handleUsernameChange} id="username" autoComplete="username"/>
            <Input label={isManagementMode ? 'Password':'PIN'} value={credential} onChange={handleCredentialChange} id="credential" type="password" error={errors.credential} inputMode={isManagementMode ? 'text': 'numeric'} pattern={isManagementMode ? undefined :'[0-9]*'} maxLength={isManagementMode ? 128 : 4} autoComplete={isManagementMode ? 'current-password' : 'off'} />
            <Button variant="worker" type="submit" className="mt-7 min-h-14 w-full text-lg" disabled={isSubmitting}>
              {isSubmitting ? 'Signing In...' : 'Sign In'}
              </Button>
            <p className="mt-5 text-sm text-[#657b69]">
              Having trouble? Ask a manager for help.
            </p>
            <div>
              {isBadSubmit && (
              <p className="text-sm text-error" role="alert">
                Please correct the highlighted fields.
                </p>
                  )}
              {authenticationError && (
                <DismissibleNotice>
                    {authenticationError}
                </DismissibleNotice>
              )}
            </div>
          </div>
        </form>
      </section>
    </main>
  );

};
