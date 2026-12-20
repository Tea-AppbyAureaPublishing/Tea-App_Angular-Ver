import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Navbar } from '../navbar/navbar';
import { StoreModal } from '../store-modal/store-modal';

@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [RouterOutlet, Navbar, StoreModal],
  templateUrl: './layout.html',
  styleUrl: './layout.css'
})
export class Layout {}
