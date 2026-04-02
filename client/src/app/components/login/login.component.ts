import { Component, ElementRef, HostListener, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { catchError, of, tap } from 'rxjs';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css'],
})
export class LoginComponent implements OnInit {

  loginForm!: FormGroup;
  errorMessage: string | null = null;

  // password eye state
  passwordVisible = false;
  isPasswordRevealing = false;

  // theme state
  currentTheme: 'night' | 'day' = 'night';

  constructor(
    private formBuilder: FormBuilder,
    private authService: AuthService,
    private router: Router,
    private el: ElementRef
  ) {}

  ngOnInit(): void {
    this.loginForm = this.formBuilder.group({
      username: ['', [
        Validators.required,
        Validators.pattern(/^[a-zA-Z0-9]+$/)
      ]],
      password: ['', [
        Validators.required,
        Validators.minLength(8)
      ]]
    });
  }

  onSubmit(): void {
    if (this.loginForm.invalid) {
      this.errorMessage = 'Please fill out the form correctly.';
      return;
    }

    this.errorMessage = null;

    this.authService.login(this.loginForm.value).pipe(
      tap(response => {
        if (!response) return;

        const role = response.roles;

        localStorage.setItem(
          'username',
          this.loginForm.value.username
        );

        if (role === 'PLANNER') {
          this.router.navigate(['/planner-dashboard']);
        } else if (role === 'STAFF') {
          this.router.navigate(['/staff-dashboard']);
        } else if (role === 'CLIENT') {
          this.router.navigate(['/client-dashboard']);
        }
      }),
      catchError(error => {
        console.error('Login error:', error);
        this.errorMessage = 'Invalid username or password';
        return of(null);
      })
    ).subscribe();
  }

  // eye click => roll + explode + reveal for a while
  onRevealClick(): void {
    this.isPasswordRevealing = true;
    this.passwordVisible = true;

    const animationDuration = 800;      // ms
    const visibleExtraTime = 2000;      // ms

    setTimeout(() => {
      this.isPasswordRevealing = false;
    }, animationDuration);

    setTimeout(() => {
      this.passwordVisible = false;
    }, animationDuration + visibleExtraTime);
  }

  stopPasswordRevealAnimation(): void {
    this.isPasswordRevealing = false;
  }

  // theme toggle
  toggleTheme(): void {
    this.currentTheme = this.currentTheme === 'night' ? 'day' : 'night';
  }

  // cursor glow for background
  @HostListener('document:mousemove', ['$event'])
  onMouseMove(e: MouseEvent) {
    const orb = this.el.nativeElement.querySelector('.ep-login-orb') as HTMLElement | null;
    if (!orb) return;
    orb.style.left = `${e.clientX}px`;
    orb.style.top = `${e.clientY}px`;
    orb.style.opacity = '0.6';
  }

  @HostListener('document:mouseleave')
  onMouseLeave() {
    const orb = this.el.nativeElement.querySelector('.ep-login-orb') as HTMLElement | null;
    if (!orb) return;
    orb.style.opacity = '0';
  }
}