import {
Column,
CreateDateColumn,
Entity,
ManyToOne,
OneToMany,
PrimaryGeneratedColumn,
JoinColumn,
Index,
} from 'typeorm';

import type { Relation } from 'typeorm';
import { Showing } from '../../showings/entities/showing.entity.js';
import { User } from '../../users/entities/user.entity.js';
import { BookingSeat } from './booking-seat.entity.js';

@Entity('bookings')
export class Booking {
@PrimaryGeneratedColumn('uuid')
id!: string;

@Column({ name: 'showing_id', type: 'uuid', nullable: false })
showingId!: string;

@Index('IDX_bookings_user_id')
@Column({ name: 'user_id', type: 'uuid', nullable: false })
userId!: string;

@ManyToOne(() => User, (user) => user.bookings, { nullable: false, onDelete: 'RESTRICT' })
@JoinColumn({ name: 'user_id' })
user!: Relation<User>;

@Column({ name: 'total_price', type: 'integer', nullable: false })
totalPrice!: number;

@CreateDateColumn({
name: 'created_at',
type: 'timestamptz',
default: () => 'now()',
})
createdAt!: Date;

@ManyToOne(() => Showing, (showing) => showing.bookings, {
nullable: false,
onDelete: 'RESTRICT',
})
@JoinColumn({ name: 'showing_id' })
showing!: Relation<Showing>;

@OneToMany(() => BookingSeat, (bookingSeat) => bookingSeat.booking)
seats!: Relation<BookingSeat[]>;
}