import { Component, ElementRef, HostListener, OnInit } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  Validators,
  AbstractControl,
  AsyncValidatorFn
} from '@angular/forms';
import { AuthService } from '../../services/auth.service';
import { HttpErrorResponse } from '@angular/common/http';
import { debounceTime, distinctUntilChanged, switchMap, map, of } from 'rxjs';

@Component({
  selector: 'app-registration',
  templateUrl: './register.component.html',
  styleUrls: ['./register.component.css']
})
export class RegisterComponent implements OnInit {

  registrationForm!: FormGroup;
  successMessage: string | null = null;
  errorMessage: string | null = null;

  currentTheme: 'night' | 'day' = 'night';

  // password eye state
  passwordVisible = false;

  constructor(
    private formBuilder: FormBuilder,
    private authService: AuthService,
    private el: ElementRef
  ) {}

  ngOnInit(): void {
    this.registrationForm = this.formBuilder.group({
      username: ['', {
        validators: [Validators.required],
        asyncValidators: [this.usernameExistsValidator()],
        updateOn: 'blur'
      }],
      email: ['', {
        validators: [Validators.required, Validators.email],
        asyncValidators: [this.emailExistsValidator()],
        updateOn: 'blur'
      }],
      password: ['', [Validators.required, Validators.minLength(8)]],
      role: ['', Validators.required]
    });
  }

  onSubmit(): void {
    if (this.registrationForm.invalid) {
      this.registrationForm.markAllAsTouched();
      this.errorMessage = 'Please fill out the form correctly.';
      return;
    }

    this.successMessage = null;
    this.errorMessage = null;

    const payload = this.registrationForm.value;

    this.authService.createUser(payload).subscribe({
      next: () => {
        this.successMessage = 'Registration successful!';
        this.registrationForm.reset();
      },
      error: (err: HttpErrorResponse) => {
        this.errorMessage =
          err?.error?.message ||
          err?.message ||
          'Something went wrong. Please try again.';
        console.error('Registration error:', err);
      }
    });
  }

  // async username validator
  usernameExistsValidator(): AsyncValidatorFn {
    return (control: AbstractControl) => {
      if (!control.value) return of(null);

      return of(control.value).pipe(
        debounceTime(500),
        distinctUntilChanged(),
        switchMap(username =>
          this.authService.checkUsernameExists(username)
        ),
        map(exists => (exists ? { usernameTaken: true } : null))
      );
    };
  }

  // async email validator
  emailExistsValidator(): AsyncValidatorFn {
    return (control: AbstractControl) => {
      if (!control.value || control.invalid) return of(null);

      return of(control.value).pipe(
        debounceTime(500),
        distinctUntilChanged(),
        switchMap(email =>
          this.authService.checkEmailExists(email)
        ),
        map(exists => (exists ? { emailTaken: true } : null))
      );
    };
  }

  // password eye
  togglePassword(): void {
    this.passwordVisible = !this.passwordVisible;
  }

  // theme toggle (same as login)
  toggleTheme(): void {
    this.currentTheme = this.currentTheme === 'night' ? 'day' : 'night';
  }

  // cursor glow for background
  @HostListener('document:mousemove', ['$event'])
  onMouseMove(e: MouseEvent) {
    const orb = this.el.nativeElement.querySelector('.auth-orb') as HTMLElement | null;
    if (!orb) return;
    orb.style.left = `${e.clientX}px`;
    orb.style.top = `${e.clientY}px`;
    orb.style.opacity = '0.6';
  }

  @HostListener('document:mouseleave')
  onMouseLeave() {
    const orb = this.el.nativeElement.querySelector('.auth-orb') as HTMLElement | null;
    if (!orb) return;
    orb.style.opacity = '0';
  }
}